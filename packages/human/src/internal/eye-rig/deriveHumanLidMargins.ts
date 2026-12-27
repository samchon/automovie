import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import { splitHumanOpeningRim } from "../skin-rig/splitHumanOpeningRim";
import { traceHumanOpeningRim } from "../skin-rig/traceHumanOpeningRim";
import type { IHumanLidBoundaries } from "./IHumanLidBoundaries";

/**
 * Recover the posterior edges of the lids.
 *
 * They are the rim of the pocket that holds the eyeball. Split that cycle at its
 * canthi, the lateral extrema in the seated head. Both paths run towards +Z.
 *
 * @param mesh Realized skin and owner charts before weight truncation.
 * @param notes Takes an entry for each eye whose rim gives no two paths. Its
 *   paths are absent then.
 * @returns The posterior paths and the rim that the face holds fixed.
 */
export function deriveHumanLidMargins(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly coordinates: ArrayLike<number>;
    readonly owners: readonly string[];
  },
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanLidBoundaries {
  const { indices, coordinates, positions } = mesh;
  const pocket: readonly boolean[] = mesh.owners.map((owner: string): boolean =>
    HUMAN_EYE_POCKET_OWNERS.has(owner),
  );
  const margins: Map<number, [number[], number[]]> = new Map();
  const influence: Map<number, number> = new Map();
  if (!pocket.includes(true)) return { margins, influence };
  const links: Map<number, number[]> =
    traceHumanOpeningRim(
      indices,
      (v: number): boolean => pocket[coordinates[3 * v]!]!,
    );
  for (const v of links.keys()) influence.set(v, 1);
  for (const sign of [-1, 1]) {
    const cycle: number[] = [...links.keys()].filter((v: number): boolean =>
      Math.sign(positions[3 * v + 2]!) === sign,
    );
    if (cycle.length === 0) continue;
    const split: [number[], number[]] | null = splitHumanOpeningRim(
      positions,
      links,
      cycle,
    );
    if (split) margins.set(sign, split);
    else notes.push({
      node: sign > 0 ? "eye.right" : "eye.left",
      contract: "the edges of the lids form one loop",
      detail: `The rim of the ${sign > 0 ? "right" : "left"} eye with its ${cycle.length} vertices is no single closed loop, so its lids have no edges to follow.`,
    });
  }
  return { margins, influence };
}
