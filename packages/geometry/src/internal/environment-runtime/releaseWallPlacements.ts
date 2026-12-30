import type { IAutoMovieEnvironmentRouteGraph, IAutoMovieSpaceLayer, IAutoMovieVector3 } from "@automovie/interface";

import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { inverse, prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentPatch } from "./environmentPatch";
import { planPieces } from "./planPieces";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { routeLink } from "./routeLink";

/** Open the selected cuts on a retained layout. No building or wall is laid out again. */
export function releaseWallPlacements(
  state: IEnvironmentState,
  released: readonly string[],
  digest: (input: unknown) => string,
  tell: (fault: EnvironmentFault) => void,
): IEnvironmentState {
  const requested = new Set(released);
  const removed = new Set<string>();
  const layers = new Map<string, IAutoMovieSpaceLayer>();
  const rooms = new Map(state.rooms.map((room) => [room.spaceId, room]));
  const spaces = new Map(state.layout.spaces.map((space) => [space.id, space]));
  const next = { ...state, portals: [...state.portals], links: [...state.links], patches: [...state.patches] };
  const shapeOf = prepareGroundShapes(digest);
  const thresholds: IEnvironmentState["collisions"] = [];
  for (const { id, release, frame } of state.layout.placements) {
    if (!release || !requested.has(id)) continue;
    if ("type" in release) {
      removed.add(id);
      const point = preparePoint(frame);
      const opening = (ring: IAutoMovieVector3[]) => {
        if ((sumDoubledArea(ring, "x", "z") > 0) === (release.type === "floor")) ring.reverse();
        return { id, outline: ring.map(point), to: null, placement: null };
      };
      const candidates = release.spaceId ? [rooms.get(release.spaceId)] : rooms.values();
      const local = inverse(frame);
      const toLocal = preparePoint(local);
      for (const room of candidates) {
        if (!room || (!release.spaceId && !room.spaceId.startsWith(release.layer + "/"))) continue;
        if (!room.faces.some((face) => face.id === release.face)) continue;
        rooms.set(room.spaceId, { ...room, faces: room.faces.map((face) => {
          if (face.id !== release.face) return face;
          if (release.type !== "roof") return {
            ...face, openings: [...face.openings, opening(release.outline.map(({ x, y: z }, i) =>
              ({ x, z, y: release.heights[i]! })))],
          };
          // The same plane can cover several rooms. Intersect in the building's plan, even on a turned layer.
          const project = (ring: readonly IAutoMovieVector3[]) => ring.map(toLocal).map(({ x, z }) => ({ x, y: z }));
          const cut = combinePlanarRegions([{ outer: project(face.outline), holes: face.holes.map(project) }],
            [{ outer: [...release.outline] }], "intersection");
          if (!cut.success) tell(new EnvironmentFault(["released", released.indexOf(id)], cut.errors[0]!.reason));
          if (!cut.value?.length) return face;
          const normal = rotateVector(local.rotation, face.normal);
          const p = toLocal(face.outline[0]!);
          const lift = (ring: typeof release.outline) => ring.map(({ x, y: z }) =>
            ({ x, z, y: p.y - (normal.x * (x - p.x) + normal.z * (z - p.z)) / normal.y }));
          const openings = cut.value.flatMap(({ outer, holes }) =>
            holes?.length ? planPieces(lift(outer), holes.map(lift)) : [lift(outer)]);
          return { ...face, openings: [...face.openings, ...openings.map(opening)] };
        }) });
      }
      continue;
    }
    const { from, to, boundary, outline, crossings } = release;
    let layer = layers.get(release.layer);
    if (!layer) {
      const source = state.layers.find((row) => row.id === release.layer);
      if (!source) continue;
      layer = { ...source, openings: [...source.openings], connectors: [...source.connectors] };
      layers.set(layer.id, layer);
    }
    const wall = layer.boundaries.find((row) => row.id === boundary);
    if (!wall?.face) continue;
    removed.add(id);
    layer.openings.push({ id, boundary, kind: "passage", fill: null, profile: { outline: [...outline] } });
    const { origin, rotation, thickness } = wall.face;
    const base = { position: origin, rotation };
    const point = preparePoint(base);
    const half = thickness / 2;
    for (const spaceId of [from, to]) {
      const room = spaceId && rooms.get(spaceId);
      if (!room) continue;
      const ring = outline.map(({ x, y }) => point({ x, y, z: spaceId === from ? -half : half }));
      if (spaceId === from) ring.reverse();
      rooms.set(room.spaceId, { ...room, faces: room.faces.map((face) => face.id !== boundary ? face : {
        ...face, openings: [...face.openings, { id, outline: ring, to: face.behind, placement: null }],
      }) });
    }
    if (to && crossings.length)
      layer.connectors.push({ id, kind: "passage", spaces: [...wall.spaces], elements: [] });
    for (const [index, { center, width, height }] of crossings.entries()) {
      const key = index ? id + "/" + (index + 1) : id;
      const at = prepareCompose(base)(environmentFrame({ x: center, y: 0, z: 0 }));
      const portal = (spaceId: string, side: "from" | "to"): IAutoMovieEnvironmentRouteGraph.IPortal => ({
        id: key + "/" + side, spaceId, kind: "opening", width, height,
        frame: prepareCompose(at)(environmentFrame({ x: 0, y: 0, z: side === "from" ? -half : half })),
      });
      const a = portal(from, "from");
      const space = spaces.get(from);
      const patch = environmentPatch(release.layer, from, {
        id: key + "/threshold", kind: "floor", height: { kind: "constant", value: 0 },
        polygon: [
          { x: -width / 2, y: 0, z: -half }, { x: width / 2, y: 0, z: -half },
          { x: width / 2, y: 0, z: half }, { x: -width / 2, y: 0, z: half },
        ],
      }, at, true, false, undefined, space?.frame);
      next.patches.push({ ...patch, headroom: height });
      thresholds.push(...shapeOf(patch));
      if (space) spaces.set(from, { ...space, surfaces: [...space.surfaces, patch.support.surfaceId] });
      if (to === null) next.portals.push(a);
      else {
        const b = portal(to, "to");
        routeLink(next, key, a, b, [{
          kind: "level", points: [a.frame.position, b.frame.position], width, height,
          spaceId: from, surfaceId: patch.support.surfaceId, availableStart: null,
        }]);
      }
    }
  }
  for (const [index, id] of released.entries())
    if (!removed.has(id)) tell(new EnvironmentFault(["released", index], "No releasable placement " + id));
  if (!removed.size) return state;
  next.patches = next.patches.filter(({ support }) => {
    if (!removed.has(support.entryId)) return true;
    const space = spaces.get(support.spaceId);
    if (space) spaces.set(space.id, { ...space, surfaces: space.surfaces.filter((id) => id !== support.surfaceId) });
    return false;
  });
  const ids = [...removed];
  return {
    ...next,
    layout: {
      ...state.layout,
      key: digest({ layout: state.layout.key, released: ids }),
      placements: state.layout.placements.filter(({ id }) => !removed.has(id)),
      spaces: [...spaces.values()],
    },
    collisions: [...state.collisions.filter(({ entryId }) => !removed.has(entryId)), ...thresholds],
    worldKey: digest({ world: state.worldKey, released: ids }),
    drawings: state.drawings.filter(({ placement }) => !removed.has(placement)),
    layers: state.layers.map((layer) => layers.get(layer.id) ?? layer),
    rooms: [...rooms.values()],
  };
}
