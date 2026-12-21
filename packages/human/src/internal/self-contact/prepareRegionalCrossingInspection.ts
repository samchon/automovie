import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePose,
} from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";

/** Run the physical self-query on the same material triangles for each pose. */
export function prepareRegionalCrossingInspection(
  skin: IAutoMovieHumanPreparedSkin,
  selected: number[],
  check: string,
  measure?: (positions: ArrayLike<number>, name: string) => IAutoMovieInspectionDiagnostics.IFinding[],
) {
  const { positions, physicalVertices } = viewPreparedMesh(skin.bodyMesh);
  const query = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions, indices: selected, normals: null, uvs: null, skin: null,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
  });
  const probe = skin.instantiate();
  return {
    inspect(pose: IAutoMoviePose, name: string): IAutoMovieInspectionDiagnostics.IFinding[] {
      const applied = probe.applyPose(pose);
      if (!applied.success) throw new Error(JSON.stringify(applied.errors));
      const posed = probe.positions();
      const { crossings } = query(posed);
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
      const findings: IAutoMovieInspectionDiagnostics.IFinding[] = Array.from(groups, ([key, { count, first, second }]) => ({
        check, key: `${name}:${key}`, code: "crossing",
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
      if (measure) findings.push(...measure(posed, name));
      return findings;
    },
    dispose: () => probe.dispose(),
  };
}
