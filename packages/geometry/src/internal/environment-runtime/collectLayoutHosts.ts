import type {
  IAutoMovieEnvironmentEntry,
  IAutoMoviePlanarRegion,
  IAutoMovieEnvironmentOutline,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathValue } from "../path-tree/pathValue";
import { prepareCompose, preparePoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { boxCorners, scale } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IHostMatter } from "./IHostMatter";
import { collectRegionHosts } from "./collectRegionHosts";

const PLAN = prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);

/** Collect the actual compiled pieces under the declaration that owns each cut. */
export function collectLayoutHosts(
  state: IEnvironmentState,
  entries: ReadonlyMap<string, IAutoMovieEnvironmentEntry>,
  frames: IPathTree<string, IAutoMovieRigidTransform>,
  qualify: (path: readonly [string, ...string[]]) => string,
): IHostMatter[] {
  const hosts: IHostMatter[] = [];
  const owners = new Map([...entries.keys()].map((id) => [qualify([id]), id]));
  const byOwner = new Map<string, typeof state.layout.placements[number][]>();
  const byPlacement = new Map<string, typeof state.collisions>();
  for (const placement of state.layout.placements) {
    let group = byOwner.get(placement.entryId);
    if (!group) byOwner.set(placement.entryId, group = []);
    group.push(placement);
  }
  for (const shape of state.collisions) {
    if (shape.geometry.kind === "ground") continue;
    let group = byPlacement.get(shape.entryId);
    if (!group) byPlacement.set(shape.entryId, group = []);
    group.push(shape);
  }
  for (const layer of state.layers) {
    const id = owners.get(layer.id);
    const entry = id === undefined ? undefined : entries.get(id);
    if (!id || entry?.type !== "place" || entry.content.type !== "building") continue;
    const body = entry.content;
    const pieces = byOwner.get(id) ?? [];
    const literal = new Map(pieces.map((p) => [p.path.slice(1).join("/"), p.id]));
    for (const boundary of layer.boundaries) {
      if (!boundary.face) continue;
      hosts.push({
        id: id + "/" + boundary.id, aliases: [boundary.id], owner: id, faceId: boundary.id,
        placements: boundary.elements.flatMap((key) => literal.get(key) ?? []),
        type: "wall", frame: { position: boundary.face.origin, rotation: boundary.face.rotation },
        thickness: boundary.face.thickness, outline: boundary.face.outline,
      });
    }
    const kinds = new Map(layer.elements.map((e) => [e.id, e.kind]));
    const slabs = new Map<string, typeof pieces>();
    for (const p of pieces) {
      const kind = kinds.get(p.path.slice(1).join("/"));
      if (kind !== "floor" && kind !== "ceiling" && kind !== "roof") continue;
      const name = qualify([id, ...p.path.slice(1, 4)]);
      let group = slabs.get(name);
      if (!group) slabs.set(name, group = []);
      group.push(p);
    }
    for (const [qualified, group] of slabs) {
      const piece = group[0]!;
      const parts = piece.path.slice(1, 4);
      const roof = piece.path[1] === "roofs" ? body.roofs?.find((r) => r.id === parts[1]) : undefined;
      const thickness = roof?.thickness ?? body.slabThickness;
      const domains: IAutoMoviePlanarRegion[] = [];
      const relative = prepareRelative(piece.frame);
      for (const p of group) for (const shape of byPlacement.get(p.id) ?? []) {
        const geometry = shape.geometry;
        if (geometry.kind !== "box" && geometry.kind !== "hull") continue;
        const corners = geometry.kind === "box" ?
          boxCorners(scale(geometry.halfExtents, -1), geometry.halfExtents) : geometry.points;
        const local = preparePoint(relative(shape.frame));
        const outer = prepareVertices("x", "z")(corners.map(local)).map(({ x, z }) => ({ x, y: z }));
        if (outer.length >= 3) domains.push({ outer });
      }
      if (!domains.length) continue;
      const faceId = parts.join("/");
      const name = qualified.slice(layer.id.length + 1);
      hosts.push({
        id: id + "/" + name, aliases: [name, qualified, id + "/" + faceId], owner: id, faceId,
        roomId: roof ? undefined : qualify([id, ...parts.slice(0, 2)]),
        placements: group.map((p) => p.id), type: "slab", thickness, domains,
        frame: prepareCompose(piece.frame)({ position: { x: 0, y: thickness / 2, z: 0 }, rotation: PLAN }),
      });
    }
  }
  for (const region of state.regions ?? [])
    for (const host of collectRegionHosts(region))
      hosts.push({ ...host, owner: region.path[0], faceId: host.id });
  for (const [id, entry] of entries) {
    if (entry.type !== "place") continue;
    const frame = pathValue(frames, [id]);
    const body = entry.content;
    if (!frame || (body.type !== "mass" && body.type !== "terrain")) continue;
    const mass = body.type === "mass";
    const thickness = mass ? body.height : 1;
    const owner = qualify([id]);
    hosts.push({
      id, owner: id, aliases: mass ? [owner, id + "/facade", owner + "/facade"] : [owner],
      placements: mass ? [qualify([id, "facade"])] : [], type: mass ? "slab" : "hillside",
      thickness, frame: prepareCompose(frame)({
        position: { x: 0, y: mass ? thickness / 2 : 0, z: 0 }, rotation: PLAN,
      }),
      ...outlinePlan(mass ? body.outline : {
        type: "rectangle", x: 0, z: 0, width: body.width, depth: body.depth,
      }),
    });
  }
  return hosts;
}

function outlinePlan(outline: IAutoMovieEnvironmentOutline) {
  const xy = ({ x, z }: { x: number; z: number }): IAutoMovieVector2 => ({ x, y: z });
  if (outline.type === "polygon") return {
    outline: outline.vertices.map(xy), holes: outline.holes?.map((ring) => ring.map(xy)),
  };
  const { x, z, width, depth } = outline;
  return { outline: [{ x, y: z }, { x: x + width, y: z },
    { x: x + width, y: z + depth }, { x, y: z + depth }] };
}
