import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_LOFT } from "./HUMAN_HAIR_LOFT";
import type { IHumanHairComb } from "./IHumanHairComb";
import type { IHumanHairFlow } from "./IHumanHairFlow";
import { clearHumanHairStep } from "./clearHumanHairStep";
import { launchHumanHair } from "./launchHumanHair";

/**
 * Comb one guide from its root over the head until it hangs.
 *
 * Ported from the knot integration of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors): each step bends the last direction toward the fall
 * with a weight that grows along the hair, lifts it near the root, and routes
 * hair in front of the face to its side of the parting. The author's test keeps
 * every strand on its root and outside the head.
 *
 * Three things differ. The generated skin replaces the author's ellipsoid, so
 * a step also clears the ears. Each step keeps its exact length after a push,
 * as `generate_length_locked_combed_guides` in length_matrix_comb.py does. And
 * a level cut follows the same path to the hem instead of to a length.
 *
 * @param cranium Head the guide stays outside.
 * @param flow Styled parting and sweep.
 * @param comb Root, extent and steps.
 * @returns Points from root to tip, three numbers each, or null when the guide
 *   cannot reach its hem.
 */
export function combHumanHair(
  cranium: IHumanHairCranium,
  flow: IHumanHairFlow,
  comb: IHumanHairComb,
): number[] | null {
  const { position, normal, length, mean, steps, hem }: IHumanHairComb = comb;
  const { centre, breadth, depth, height }: IHumanHairCranium = cranium;
  const step: number = length / steps;
  const side: number = -(position[2] - centre[2]) - (flow.part ?? 0) * breadth >= 0
    ? -1
    : 1;
  // From the vertex a guide crosses at most half the head's outline before it
  // falls the whole drop.
  const limit: number = hem === null
    ? steps
    : Math.ceil((length + Math.PI * Math.max(breadth, depth, height)) / step);
  const points: number[] = [...position];
  let last: AutoMovieVector3Tuple = [...position];
  let heading: AutoMovieVector3Tuple = launchHumanHair(
    cranium,
    flow,
    position,
    normal,
  );
  for (let k: number = 1; k <= limit; ++k) {
    const share: number = Math.min(1, k / steps);
    const fall: number = 0.18 + 0.62 * Math.min(1, 1.5 * share);
    const loft: number = HUMAN_HAIR_LOFT / Math.max(0.04, mean) *
      Math.max(0, 1 - 2.2 * share);
    const bent: AutoMovieVector3Tuple = Vector.combine([
      [1 - 0.35 * fall, heading],
      [loft, normal],
    ]);
    bent[1] -= fall;
    if (
      last[0] > centre[0] + 0.55 * depth &&
      last[1] < centre[1] + 0.4 * height
    ) {
      bent[2] += 0.6 * side;
      bent[0] -= 0.45;
    }
    heading = Vector.unit(Vector.combine([
      [0.62, heading], [0.38, Vector.unit(bent) ?? heading],
    ])) ?? heading;
    const gap: number = breadth * (0.03 + 0.04 * Math.min(1, 2 * share)) +
      0.45 * HUMAN_HAIR_LOFT * Math.sin(Math.min(Math.PI * share, Math.PI / 2));
    const next: AutoMovieVector3Tuple = clearHumanHairStep(
      cranium,
      last,
      Vector.combine([
        [1, last],
        [step, heading],
      ]),
      step,
      gap,
    );
    heading = Vector.unit(Vector.sub(next, last)) ?? heading;
    if (hem !== null && next[1] <= hem) {
      points.push(...Vector.combine([
        [1, last], [(last[1] - hem) / (last[1] - next[1]), Vector.sub(next, last)],
      ]));
      return points;
    }
    points.push(...next);
    last = next;
  }
  return hem === null ? points : null;
}
