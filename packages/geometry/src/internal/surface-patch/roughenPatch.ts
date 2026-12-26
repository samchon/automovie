import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchRim } from "./IPatchRim";
import type { IPatchTerm } from "./IPatchTerm";
import { assemblePatchOperators } from "./assemblePatchOperators";
import { movePatch } from "./movePatch";
import { multiplyPatchRows } from "./multiplyPatchRows";
import { preparePatchSystem } from "./preparePatchSystem";
import { readPatchBend } from "./readPatchBend";
import { readPatchChange } from "./readPatchChange";

/**
 * Move a first triangulation towards a smooth surface that keeps its rim. Its
 * normals mean nothing yet, so all three coordinates move, each for the integral
 * of its own squared Laplacian.
 *
 * @returns False when the metric of the mesh admits no solution.
 */
export function roughenPatch(mesh: IPatchMesh, rim: IPatchRim): boolean {
  const { positions, fixed } = mesh;
  const free: number = positions.length / 3 - fixed;
  if (free === 0) return true;
  const operators = assemblePatchOperators(mesh);
  const { areas } = operators;
  if (areas.some((area) => area <= 0)) return false;
  const change: Map<number, number>[] = readPatchChange(mesh, rim, operators);
  const terms: IPatchTerm[] = [
    {
      rows: multiplyPatchRows(
        change,
        (v) => new Map([...change[v]!].map(([i, x]) => [i, x * areas[v]!])),
        free,
      ),
      weight: 1,
    },
  ];
  const solve = preparePatchSystem(terms, positions.slice(3 * fixed)).factor(
    terms,
  );
  if (solve === null) return false;
  const bend: Float64Array = readPatchBend(mesh, rim, operators);
  const moves: Float64Array[] = [0, 1, 2].map((d) => {
    const right: Float64Array = new Float64Array(free);
    change.forEach((row, v): void => {
      const pull: number = bend[3 * v + d]! * areas[v]!;
      for (const [i, entry] of row) right[i]! -= entry * pull;
    });
    return solve(right);
  });
  // Fifty-two halvings bring any displacement below the rounding of the place.
  for (let share: number = 1; share > Number.EPSILON; share /= 2)
    if (movePatch(mesh, (i, d) => share * moves[d]![i]!) !== null) break;
  return true;
}
