import type { IAutoMovieHumanTrunkGuides } from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_GUIDES_SECTORS } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SECTORS";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkQuadrantPhase } from "../trunk-quadrant/humanTrunkQuadrantPhase";
import { humanTrunkQuadrantWeights } from "../trunk-quadrant/humanTrunkQuadrantWeights";

type Weights = ReturnType<typeof humanTrunkQuadrantWeights>;

/** The fixed interior knots read by seam assembly, independent of the person's dimensions. */
export const HUMAN_TRUNK_RING_WEIGHTS: readonly ((t: number) => Weights)[] =
  HUMAN_TRUNK_GUIDES_SECTORS.map(({ guides }: IAutoMovieHumanTrunkGuides.ISector) => {
    const first: number = HUMAN_TRUNK_GUIDES_KNOT[guides[0]];
    const last: number = HUMAN_TRUNK_GUIDES_KNOT[guides[1]];
    const start: number = humanTrunkQuadrantPhase(first);
    const span: number = humanTrunkQuadrantPhase(last) - start;
    const phases: number[] = [];
    const left: Weights[] = [];
    const right: Weights[] = [];
    // Each guide owns its knot and both neighbours. Keep the subtraction
    // used by the reflected sector, which can round to a different phase.
    for (let k: number = first + 2; k <= last - 2; ++k) {
      const t: number = humanTrunkQuadrantPhase(k);
      const mirror: number = 2 * Math.PI - humanTrunkQuadrantPhase(HUMAN_TRUNK_QUADRANT_ORDER - k);
      phases.push(t);
      left.push(humanTrunkQuadrantWeights((t - start) / span));
      right.push(t === mirror ? left[left.length - 1]! : humanTrunkQuadrantWeights((mirror - start) / span));
    }
    return (t: number): Weights => {
      // Both assembly directions visit only integer knots. Recover the
      // index without snapping the phase used for the weights.
      const i: number = Math.round(t * HUMAN_TRUNK_QUADRANT_ORDER / (2 * Math.PI)) - first - 2;
      return t === phases[i] ? left[i]! : right[i]!;
    };
  });
