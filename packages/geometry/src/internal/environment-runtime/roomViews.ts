import type {
  IAutoMovieEnvironmentRoomViews,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import { chooseViewpoints } from "../viewpoint-choice/chooseViewpoints";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { sceneTriangles } from "./sceneTriangles";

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
  state: Pick<IEnvironmentState, "layout" | "drawings" | "rooms">,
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
  const add = (triangle: readonly V[]): void => {
    for (const { x, y, z } of triangle) {
      indices.push(positions.length / 3);
      positions.push(x, y, z);
    }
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
        add([0, 1, 2].map((corner) => world(points[triangles[i + corner]!]!)));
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
  const building: readonly string[] = state.layout.spaces.find((space) => space.id === spaceId)!.path.slice(
    0,
    -2,
  );
  const isFace = (path: readonly string[]): boolean => {
    if (building.some((name, i) => path[i] !== name)) return false;
    const own: string = path.slice(building.length).join("/");
    return room.faces.some(({ id }) => own === id || own.startsWith(id + "/"));
  };
  for (const { id, path, frame, bounds } of state.layout.placements) {
    const scene = drawn.get(id);
    if (!scene || !bounds || isFace(path) ||
      extent.some(({ axis, least, most }) => bounds.min[axis] >= most || bounds.max[axis] <= least))
      continue;
    const point = preparePoint(frame);
    for (
      const triangle of
      sceneTriangles(scene, (part) =>
        tell(new EnvironmentFault([], `No faces of ${part} in ${id} can be read, so it hides nothing here`)))
    )
      add(triangle.map(point));
  }
  const floor = room.faces.find((face) => face.kind === "floor")!;
  const plan = (ring: readonly V[]): IAutoMovieVector2[] => ring.map(
    ({ x, z }) => ({ x, y: z }),
  );
  const ground = { outer: plan(floor.outline), holes: floor.holes.map(plan) };
  const { least, most } = extent[1]!;
  const chosen = chooseViewpoints({
    ...asked,
    mesh: { positions, indices },
    triangles: [...owners.keys()],
    stands: (eye) => eye.y > least && eye.y < most && inPlanarRegion({ x: eye.x, y: eye.z }, ground) && (stands?.(eye) ?? true),
  });
  if (!chosen.success)
    throw new AggregateError(chosen.errors.map(({ path, reason }) =>
      new EnvironmentFault(path.split(".").slice(1), reason)));
  return {
    ...chosen.value,
    unread: chosen.value.unread.map(({ triangle, point, area }) => ({
      face: owners[triangle]!,
      point,
      area,
    })),
  };
}
