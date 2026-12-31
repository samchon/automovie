import type {
  IAutoMovieEnvironmentRoomViews,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { restExtent } from "../model-runtime/restExtent";
import { placeInRing } from "../planar-outline/placeInRing";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { inverse, prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import { chooseViewpoints } from "../viewpoint-choice/chooseViewpoints";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { prepareRoomScene } from "./prepareRoomScene";
import { stationPathKey } from "./stationPathKey";

/**
 * Choose the views that read the faces of one room, whatever its plan.
 *
 * The faces have to be read outside of their openings. Whatever stands in the room,
 * and whatever fills an opening, hides what lies behind it. An eye stands between the
 * floor and the ceiling, inside the plan.
 *
 * @param tell Hears of a face or a part that has no triangles, which is then left out.
 */
export function roomViews(
  state: Pick<IEnvironmentState, "layout" | "drawings" | "rooms"> & {
    readonly regions?: IEnvironmentState["regions"];
    readonly instances?: IEnvironmentState["instances"];
    readonly instanceModels?: IEnvironmentState["instanceModels"];
  },
  spaceId: string,
  { stands, ...asked }: IAutoMovieEnvironmentRoomViews.ILimits,
  tell: (fault: EnvironmentFault) => void,
): IAutoMovieEnvironmentRoomViews {
  type V = IAutoMovieVector3;
  const room = state.rooms.find((row) => row.spaceId === spaceId);
  if (!room) return { views: [], area: 0, read: 0, unread: [] };
  const positions: number[] = [];
  const indices: number[] = [];
  /** The face of each triangle that has to be read, which stand first. */
  const owners: string[] = [];
  const addTri = (a: V, b: V, c: V): void => {
    const base: number = positions.length / 3;
    indices.push(base, base + 1, base + 2);
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };
  for (const { id, normal, outline, holes, openings } of room.faces) {
    const origin: V = outline[0]!;
    const right: V = normalize(
      cross(
        Math.abs(normal.y) < 0.5 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 },
        normal,
      ),
    );
    const up: V = cross(normal, right);
    const flat = (ring: readonly V[]): IAutoMovieVector2[] => ring.map(
      (point) => {
        const from: V = subtract(point, origin);
        return { x: dot(from, right), y: dot(from, up) };
      },
    );
    const world = ({ x, y }: IAutoMovieVector2): V => ({
      x: origin.x + right.x * x + up.x * y,
      y: origin.y + right.y * x + up.y * y,
      z: origin.z + right.z * x + up.z * y,
    });
    const face = { outer: flat(outline), holes: holes.map(flat) };
    const closed = openings.length
      ? combinePlanarRegions(
          [face],
          openings.map((opening) => ({ outer: flat(opening.outline) })),
          "difference",
        )
      : partPlanarRegion(face, id);
    // Rings that cross are told where the building states them, and their parts are read.
    if (!closed.success && !closed.value?.length) {
      tell(
        new EnvironmentFault(
          [],
          `No view reads ${id}, of which nothing can be bounded: ${closed.errors[0]!.reason}`,
        ),
      );
      continue;
    }
    for (const region of closed.value ?? []) {
      const filled = triangulateRegion(region.outer, region.holes ?? [], id);
      if (!filled.success) {
        tell(
          new EnvironmentFault(
            [],
            `A part of ${id} has no triangles, so no view reads it: ${filled.errors[0]!.reason}`,
          ),
        );
        continue;
      }
      const { points, triangles }: IAutoMovieRegionTriangulation = filled.value;
      for (let i: number = 0; i < triangles.length; i += 3) {
        addTri(
          world(points[triangles[i]!]!),
          world(points[triangles[i + 1]!]!),
          world(points[triangles[i + 2]!]!),
        );
        owners.push(id);
      }
    }
  }
  const corners: readonly V[] = room.faces.flatMap((face) => face.outline);
  const extent = (["x", "y", "z"] as const).map((axis) => {
    const values: number[] = corners.map((corner) => corner[axis]);
    return { axis, least: Math.min(...values), most: Math.max(...values) };
  });
  const drawn = new Map(
    state.drawings.map((row) => [row.placement, row.model]),
  );
  // The walls and the slabs of the building are the faces already.
  const spaceEntry = state.layout.spaces.find((space) => space.id === spaceId);
  const spacePath: readonly string[] = spaceEntry?.path ?? [];
  const building: readonly string[] =
    spacePath.length >= 3 ? spacePath.slice(0, -2) : spacePath;
  const isFace = (path: readonly string[]): boolean => {
    if (!building.length) return false;
    if (building.some((name, i) => path[i] !== name)) return false;
    const own: string = path.slice(building.length).join("/");
    return room.faces.some(({ id }) => own === id || own.startsWith(id + "/"));
  };
  interface IOccupancyEntry {
    readonly bounds: IAutoMovieWorldBounds;
    readonly containsWorld: (eye: V) => boolean;
  }
  const occupancyEntries: IOccupancyEntry[] = [];
  const preparedScenes = new Map<IAutoMovieModel, prepareRoomScene.IPrepared>();
  const prepareOnce = (
    scene: IAutoMovieModel,
    ownerId: string,
  ): prepareRoomScene.IPrepared => {
    let prepared = preparedScenes.get(scene);
    if (prepared === undefined) {
      prepared = prepareRoomScene(scene, (part) =>
        tell(new EnvironmentFault([], `No faces of ${part} in ${ownerId} can be read, so it hides nothing here`)));
      preparedScenes.set(scene, prepared);
    }
    return prepared;
  };

  for (const { id, path, frame, bounds } of state.layout.placements) {
    const scene = drawn.get(id);
    if (!scene || !bounds || isFace(path) ||
      extent.some(({ axis, least, most }) => bounds.min[axis] >= most || bounds.max[axis] <= least))
      continue;
    const prepared = prepareOnce(scene, id);
    const point = preparePoint(frame);
    for (const [a, b, c] of prepared.triangles)
      addTri(point(a), point(b), point(c));
    if (prepared.hasSolids) {
      const toModel = preparePoint(inverse(frame));
      occupancyEntries.push({
        bounds,
        containsWorld: (eye: V): boolean => prepared.contains(toModel(eye)),
      });
    }
  }
  const instanceSets = state.instances ?? [];
  const instanceModels = state.instanceModels ?? [];
  if (instanceSets.length > 0 && instanceModels.length > 0) {
    const modelByKey = new Map<string, IAutoMovieModel>();
    for (const row of instanceModels) modelByKey.set(row.key, row.model);
    const placementBounds = new Map<string, IAutoMovieWorldBounds | null>();
    for (const placement of state.layout.placements)
      placementBounds.set(placement.id, placement.bounds);
    const prototypeExtents = new Map<IAutoMovieModel, IAutoMovieWorldBounds | null>();
    const missesRoom = (box: IAutoMovieWorldBounds): boolean =>
      extent.some(({ axis, least, most }) => box.min[axis] >= most || box.max[axis] <= least);
    for (const set of instanceSets) {
      const setPath: string = stationPathKey(set.path);
      const composeSet = prepareCompose(set.frame);
      const prototypes = new Map<string, IAutoMovieModelPublication>();
      for (const proto of set.prototypes) prototypes.set(proto.id, proto.model);
      for (const item of set.transforms) {
        if (item.visible === false) continue;
        const proto = prototypes.get(item.prototype);
        const scene = proto ? modelByKey.get(proto.key) : undefined;
        if (!scene) continue;
        const fullPath: string = `${setPath}/${stationPathKey([item.id])}`;
        const sx: number = item.scale?.x ?? 1;
        const sy: number = item.scale?.y ?? 1;
        const sz: number = item.scale?.z ?? 1;
        let bounds: IAutoMovieWorldBounds | null | undefined = placementBounds.get(fullPath);
        const worldFrame = composeSet({
          position: item.translation,
          rotation: item.rotation,
        });
        if (bounds === undefined) {
          let localExtent = prototypeExtents.get(scene);
          if (localExtent === undefined) {
            localExtent = scene.parts.length ? restExtent(scene.parts) : null;
            prototypeExtents.set(scene, localExtent);
          }
          bounds = localExtent
            ? placedExtent(
                {
                  min: { x: localExtent.min.x * sx, y: localExtent.min.y * sy, z: localExtent.min.z * sz },
                  max: { x: localExtent.max.x * sx, y: localExtent.max.y * sy, z: localExtent.max.z * sz },
                },
                of(worldFrame.position, worldFrame.rotation),
              )
            : null;
        }
        if (!bounds || missesRoom(bounds)) continue;
        const prepared = prepareOnce(scene, fullPath);
        const point = preparePoint(worldFrame);
        for (const [a, b, c] of prepared.triangles) {
          addTri(
            point({ x: a.x * sx, y: a.y * sy, z: a.z * sz }),
            point({ x: b.x * sx, y: b.y * sy, z: b.z * sz }),
            point({ x: c.x * sx, y: c.y * sy, z: c.z * sz }),
          );
        }
        if (prepared.hasSolids && sx !== 0 && sy !== 0 && sz !== 0) {
          const toOccurrence = preparePoint(inverse(worldFrame));
          occupancyEntries.push({
            bounds,
            containsWorld: (eye: V): boolean => {
              const pOcc: V = toOccurrence(eye);
              return prepared.contains({
                x: pOcc.x / sx,
                y: pOcc.y / sy,
                z: pOcc.z / sz,
              });
            },
          });
        }
      }
    }
  }
  const queryOccupancy =
    occupancyEntries.length > 0 ? collisionIndex(occupancyEntries) : null;
  const occupied = (eye: V): boolean => {
    if (queryOccupancy === null) return false;
    const probe: IAutoMovieWorldBounds = { min: eye, max: eye };
    for (const entry of queryOccupancy(probe)) {
      if (entry.containsWorld(eye)) return true;
    }
    return false;
  };
  const regionRecord = state.regions?.find((row) => row.spaceId === spaceId);
  const hasOpenSide: boolean = (regionRecord?.openSides.length ?? 0) > 0;
  const floor = room.faces.find((face) => face.kind === "floor");
  const { least, most } = extent[1]!;
  const inside = floor && prepareInterior(floor);

  function prepareInterior(base: IEnvironmentState["rooms"][number]["faces"][number]): (eye: V) => boolean {
    const origin = base.outline[0]!;
    const up = base.normal;
    const right = normalize(subtract(base.outline[1]!, origin));
    const forward = cross(right, up);
    const plan = (p: V): IAutoMovieVector2 => {
      const v = subtract(p, origin);
      return { x: dot(v, right), y: dot(v, forward) };
    };
    const height = (p: V): number => dot(subtract(p, origin), up);
    const top = Math.max(...corners.map(height));
    const surfaces = room!.faces.flatMap((face) => {
      if (face.kind === "wall") return [];
      const outer = face.outline.map(plan);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const q of outer) {
        if (q.x < minX) minX = q.x;
        if (q.y < minY) minY = q.y;
        if (q.x > maxX) maxX = q.x;
        if (q.y > maxY) maxY = q.y;
      }
      const holes = [...face.holes, ...face.openings.map((opening) => opening.outline)].map((ring) => ring.map(plan));
      return [{
        face,
        contains: (p: IAutoMovieVector2, strict: boolean): boolean =>
          p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY &&
          placeInRing(p, outer) >= (strict ? 1 : 0) &&
          holes.every((ring) => placeInRing(p, ring) < 0),
      }];
    });
    const floors = surfaces.filter(({ face }) => face.kind === "floor");
    const ceilings = surfaces.filter(({ face }) => face.kind === "ceiling");
    return (eye) => {
      const h = height(eye);
      if (h <= 0 || h >= top) return false;
      const p = plan(eye);
      if (!hasOpenSide && !floors.some((row) => row.contains(p, true))) return false;
      return ceilings.every(({ face, contains }) => !contains(p, false) ||
        dot(face.normal, subtract(eye, face.outline[0]!)) > 0);
    };
  }
  const chosen = chooseViewpoints({
    ...asked,
    mesh: { positions, indices },
    triangles: [...owners.keys()],
    stands: (eye) => {
      if (stands && !stands(eye)) return false;
      if (occupied(eye)) return false;
      if (inside) return inside(eye);
      return (
        eye.x > extent[0]!.least && eye.x < extent[0]!.most &&
        eye.y > least && eye.y < most &&
        eye.z > extent[2]!.least && eye.z < extent[2]!.most
      );
    },
  });
  if (!chosen.success)
    throw new AggregateError(chosen.errors.map(({ path, reason }) =>
      new EnvironmentFault(path.split(".").slice(1), reason)), "Cannot select the room views.");
  return {
    ...chosen.value,
    unread: chosen.value.unread.map(({ triangle, point, area }) => ({
      face: owners[triangle]!,
      point,
      area,
    })),
  };
}
