import type {
  IAutoMovieModel,
  IAutoMovieSetPieceSupport,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { tessellate } from "../primitive-meshing/tessellate";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { cross, dot, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { supportProbes } from "./supportProbes";

/**
 * Report what bears each placed thing.
 *
 * @param tell Hears of a part whose faces are not there to be read, which then bears
 *   nothing. Without it the first one throws.
 */
export function environmentReport(state: Pick<IEnvironmentState, "patches" | "layout" | "mounts" | "props" |
  "terrain" | "drawings">,
  tell: (fault: EnvironmentFault) => void = (fault) => {
  throw fault;
},
): IAutoMovieSetPieceSupport[] {
  type V = IAutoMovieVector3;
  type Face = [V, V, V];
  const eps = placeWeldDistance(
    state.layout.placements.flatMap(({ bounds }) =>
      bounds ? [bounds.min, bounds.max] : [],
    ),
  );
  const declared = new Set(
    state.props.filter((p) => p.placement).map((p) => p.node),
  );
  const terrain = new Set(state.terrain.map((t) => t.placement));
  const mounts = new Map(state.mounts.map((m) => [m.node, m]));
  const surfaces = state.patches.filter((p) => p.walkable).map((
    { support, rule },
  ) =>
    ({ support, ground: prepareGroundRule(rule) }));
  const scenes = new Map(
    state.drawings.map((row) => [row.placement, row.model]),
  );
  const meshes = new Map<IAutoMovieModel["parts"], Face[]>();
  const parts = state.layout.placements.flatMap(({ id, frame, bounds }) => {
    const scene = scenes.get(id);
    if (!scene || !bounds) return [];
    const world = preparePoint(frame);
    let faces: Face[] | undefined;
    return [{ id, bounds, read: (): Face[] => {
      faces ??= triangles(scene).map(([a, b, c]): Face => [world(a), world(b), world(c)]);
      return faces;
    } }];
  });
  const nearby = collisionIndex(parts);
  return state.layout.placements.map((
    { id, bounds },
  ): IAutoMovieSetPieceSupport => {
    if (declared.has(id))
      return { node: id, status: "declared", support: null, gap: null };
    if (terrain.has(id))
      return { node: id, status: "resting", support: id, gap: 0 };
    if (!bounds)
      return { node: id, status: "unresolved", support: null, gap: null };
    const { min, max } = bounds;
    const clip = prepareClipConvexPlan([min, { ...min, x: max.x }, max, { ...max, x: min.x }]);
    const bearing: { gap: number | null; support: string | null } = { gap: null, support: null };
    let ceiling: IAutoMovieSetPieceSupport | undefined;
    for (const { support, ground } of surfaces) {
      if (support.entryId === id) continue;
      const probes = supportProbes(bounds, support.boundary, support.holes);
      if (probes.length) {
        const y = probes.reduce((y, p) => Math.max(y, ground.height(p.x, p.z)), -Infinity);
        if (y <= max.y + eps) consider(support.surfaceId, min.y - y);
      }
    }
    const column: IAutoMovieWorldBounds = { min: { ...min, y: -Number.MAX_VALUE }, max: { ...max, y: Number.MAX_VALUE } };
    for (const other of nearby(column)) {
      if (other.id === id) continue;
      for (const face of other.read()) {
        const [a, b, c] = face;
        const normal = cross(subtract(b, a), subtract(c, a));
        if (!normal.y) continue;
        const piece = clip(face);
        if (!piece.length) continue;
        const height = dot(normal, a);
        const heights = piece.map((p) => (height - normal.x * p.x - normal.z * p.z) / normal.y);
        if (normal.y > 0) {
          const y = Math.max(...heights);
          if (y <= max.y + eps) consider(other.id, min.y - y);
        } else {
          const gap = Math.min(...heights) - max.y;
          if (
            Math.abs(gap) <= eps && (!ceiling || Math.abs(gap) < Math.abs(ceiling.gap!))
          )
            ceiling = { node: id, status: "hanging", support: other.id, gap };
        }
      }
    }
    const { gap, support } = bearing;
    if (gap !== null && Math.abs(gap) <= eps)
      return { node: id, gap, support, status: "resting" };
    const mount = mounts.get(id);
    if (mount)
      return { node: id, status: "wall-borne", support: mount.wall, gap: 0 };
    if (ceiling) return ceiling;
    return { node: id, gap, support, status: gap !== null && gap < 0 ? "sunk" : "floating" };

    function consider(id: string, gap: number): void {
      if (bearing.gap === null || Math.abs(gap) < Math.abs(bearing.gap)) {
        bearing.gap = gap;
        bearing.support = id;
      }
    }
  });

  function triangles(scene: IAutoMovieModel): Face[] {
    const known = meshes.get(scene.parts);
    if (known) return known;
    const faces: Face[] = [];
    for (const { id, geometry, transform } of scene.parts) {
      if (geometry.type !== "mesh" && geometry.type !== "primitive") {
        tell(
          new EnvironmentFault(
            [],
            `Unrealized bearing geometry of ${id} in ${scene.id}, which bears nothing here`,
          ),
        );
        continue;
      }
      const mesh = geometry.type === "mesh"
        ? geometry.mesh
        : tessellate(geometry.shape);
      const pose = transform ?? identity();
      const point = preparePoint({
        position: pose.translation,
        rotation: pose.rotation,
      });
      const { positions, indices } = mesh;
      const vertices: V[] = [];
      for (let i = 0; i < positions.length; i += 3) vertices.push(point({ x: positions[i]! * pose.scale.x,
        y: positions[i + 1]! * pose.scale.y, z: positions[i + 2]! * pose.scale.z }));
      for (let i = 0; i < (indices?.length ?? vertices.length); i += 3)
        faces.push([vertices[indices?.[i] ?? i]!, vertices[indices?.[i + 1] ?? i + 1]!, vertices[indices?.[i + 2] ?? i + 2]!]);
    }
    meshes.set(scene.parts, faces);
    return faces;
  }
}
