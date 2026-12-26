import type { IPatchGauss } from "./IPatchGauss";
import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchRim } from "./IPatchRim";
import type { IPatchStep } from "./IPatchStep";
import type { IPatchSums } from "./IPatchSums";
import type { IPatchSystem } from "./IPatchSystem";
import type { IPatchSystems } from "./IPatchSystems";
import type { IPatchTerm } from "./IPatchTerm";
import { assemblePatchOperators } from "./assemblePatchOperators";
import { movePatch } from "./movePatch";
import { multiplyPatchRows } from "./multiplyPatchRows";
import { readPatchChange } from "./readPatchChange";
import { readPatchGauss } from "./readPatchGauss";
import { readPatchShape } from "./readPatchShape";
import { readPatchSums } from "./readPatchSums";
import { readPatchTurn } from "./readPatchTurn";

/**
 * Move a patch once towards the smooth surface that keeps its rim.
 *
 * The rim's tangent plane fixes the flux of the position's gradient, so the
 * curvature sum `h` is known up to and on the rim from the mesh. The patch
 * minimizes the integral of the squared gradient of `h` over the surface: the
 * curvature changes as little as it can. A neck may tighten without changing
 * `h`, as the surfaces of constant mean curvature do, so the squared difference
 * of the Gauss curvature from its harmonic continuation is added; both have the
 * same dimension and need no weight. A ball, a tube and a plane have none of
 * that energy and are therefore their own continuation, of any length. The
 * sum asked for on the rim stands one element beyond it and pulls on the rim's
 * own through that element's stiffness, as the neighbour's next row of vertices
 * would. Where only the position is kept the rim bears no bending, so `h` is
 * zero there; a patch that keeps nothing else is the film of least area.
 *
 * One call is one step of Levenberg and Marquardt along the normals, in the
 * metric of the present mesh. `h` changes by the surface Laplacian of the
 * displacement and the squared curvatures times it, by mixed linear elements
 * (Jacobson, Tosun, Sorkine and Zorin, Mixed finite elements for variational
 * surface modeling, SGP 2010). The damping weighs the squared Laplacian of the
 * displacement, which bounds the long waves that hardly change `h` and leaves
 * the short ones to the energy.
 *
 * @param damping Damping to try first. It rises until no triangle turns.
 * @param systems Eliminations kept from the steps before.
 * @returns The step, or null when the metric admits none.
 */
export function smoothPatch(
  mesh: IPatchMesh,
  rim: IPatchRim,
  damping: number,
  systems: IPatchSystems,
): IPatchStep | null {
  const { positions, fixed } = mesh;
  const free: number = positions.length / 3 - fixed;
  if (free === 0) return { moved: 0, damping };
  const operators = assemblePatchOperators(mesh);
  const { stiffness, areas } = operators;
  if (areas.some((area) => area <= 0)) return null;
  const change: Map<number, number>[] = readPatchChange(mesh, rim, operators);
  const bound: Map<number, number>[] = multiplyPatchRows(
    change,
    (v) => new Map([...change[v]!].map(([i, x]) => [i, x * areas[v]!])),
    free,
  );
  const state: IPatchSums = readPatchSums(mesh, rim, operators);
  const { normals, sums, forces } = state;
  const turn: Float64Array = readPatchTurn(mesh);
  const gauss: IPatchGauss | null = readPatchGauss(
    mesh,
    rim,
    operators,
    state,
    turn,
    systems,
  );
  const shape: Float64Array = readPatchShape(fixed, areas, sums, turn);
  for (let i: number = 0; i < free; ++i)
    change[fixed + i]!.set(i, change[fixed + i]!.get(i)! + shape[fixed + i]!);
  const curve: Map<number, number>[] = multiplyPatchRows(
    change,
    (v) => {
      const out: Map<number, number> = new Map();
      const given: boolean = v < fixed && rim.order[v]! > 0;
      for (const [w, value] of stiffness[v]!) {
        const weight: number = v === w && given ? 2 * value : value;
        for (const [i, entry] of change[w]!)
          out.set(i, (out.get(i) ?? 0) + weight * entry);
      }
      return out;
    },
    free,
  );
  const right: Float64Array = new Float64Array(free);
  change.forEach((row, v): void => {
    for (const [i, entry] of row) right[i]! -= entry * forces[v]!;
  });
  if (gauss !== null) {
    multiplyPatchRows(
      gauss.change,
      (v) =>
        new Map([...gauss.change[v]!].map(([i, x]) => [i, x / areas[v]!])),
      free,
    ).forEach((row, i): void => {
      for (const [j, value] of row)
        curve[i]!.set(j, (curve[i]!.get(j) ?? 0) + value);
    });
    gauss.change.forEach((row, v): void => {
      for (const [i, entry] of row)
        right[i]! -= (entry * gauss.excess[v]!) / areas[v]!;
    });
  }
  const damped = (): IPatchTerm[] => [
    { rows: curve, weight: 1 },
    { rows: bound, weight: damping },
  ];
  const system: IPatchSystem = systems.bend(
    damped(),
    positions.slice(3 * fixed),
  );
  for (let raised: number = 0; raised < MOST_RAISES; ++raised) {
    const solve = system.factor(damped());
    if (solve !== null) {
      const along: Float64Array = solve(right);
      const moved: number | null = movePatch(
        mesh,
        (i, d) => along[i]! * normals[3 * (fixed + i) + d]!,
      );
      if (moved !== null) return { moved, damping };
    }
    damping *= 4;
  }
  return null;
}

/** Fourfold raises that bring any step below the rounding of the places. */
const MOST_RAISES: number = 26;
