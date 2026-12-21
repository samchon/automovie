import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePose,
} from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";

/**
 * Freeze the rest-space slab from the lower knee pivot to the lumbar pivot.
 * Keep whole triangles straddling either plane, including the pelvic saddle.
 * The query retains the skin's physical aliases and original material indices.
 */
export function prepareHipCrossingInspection(skin: IAutoMovieHumanPreparedSkin) {
  const mesh = viewPreparedMesh(skin.bodyMesh);
  const { positions, indices, physicalVertices } = mesh;
  if (!indices) throw new Error("Hip inspection requires indexed skin.");
  function height(name: string): number {
    const pivot = skin.restBones.find((row) => row.bone === name);
    if (!pivot) throw new Error(`Missing hip inspection pivot ${name}.`);
    return pivot.worldPosition.y;
  }
  const low = Math.min(height("leftLowerLeg"), height("rightLowerLeg"));
  const high = height("spine");
  const selected: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    const y = positions[3 * a + 1]!, z = positions[3 * b + 1]!, w = positions[3 * c + 1]!;
    if (Math.max(y, z, w) >= low && Math.min(y, z, w) <= high)
      selected.push(a, b, c);
  }
  if (!selected.length || high <= low) throw new Error("Empty hip inspection slab.");
  const query = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions, indices: selected, normals: null, uvs: null, skin: null,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
  });
  const probe = skin.instantiate();
  return {
    inspect(pose: IAutoMoviePose, name: string): IAutoMovieInspectionDiagnostics.IFinding[] {
      const applied = probe.applyPose(pose);
      if (!applied.success) throw new Error(JSON.stringify(applied.errors));
      const { crossings } = query(probe.positions());
      const groups = new Map<string, { count: number; first: number; second: number }>();
      for (const { triangle, other } of crossings) {
        const first = selected[3 * triangle]!, second = selected[3 * other]!;
        const a = skin.coordinate(first).owner;
        const b = skin.coordinate(second).owner;
        const key = a <= b ? `${a}|${b}` : `${b}|${a}`;
        const group = groups.get(key);
        if (group) ++group.count;
        else groups.set(key, { count: 1, first: triangle, second: other });
      }
      return Array.from(groups, ([key, { count, first, second }]) => ({
        check: "human.hip-crossings", key: `${name}:${key}`, code: "crossing",
        category: "error", confidence: "confirmed", paths: [],
        message: `${name}: ${count} crossing pairs in ${key}. First triangle corners: ${JSON.stringify(
          [first, second].map((triangle) => selected.slice(3 * triangle, 3 * triangle + 3)
            .map((vertex) => ({ vertex, ...skin.coordinate(vertex) }))),
        )}`,
        witness: { measurements: [
          { name: "crossings", value: count, unit: "pairs" },
          { name: "selection", value: selected.length / 3, unit: "triangles" },
        ] },
      }));
    },
    dispose: () => probe.dispose(),
  };
}
