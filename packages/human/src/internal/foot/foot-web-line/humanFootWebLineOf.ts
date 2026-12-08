import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootCrestForefootPrepareAcross } from "../foot-crest-forefoot/humanFootCrestForefootPrepareAcross";
import { humanFootLateralForefootRingHeight } from "../foot-lateral-forefoot/humanFootLateralForefootRingHeight";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/** The web line of a foot. */
export function humanFootWebLineOf(
  input: IAutoMovieHumanFootWebLine.IInput,
): IAutoMovieHumanFootWebLine.IWebLine {
  const frame: IAutoMovieHumanFootFrame.IFrame = input.frame;
  const across: (a: number) => number =
    humanFootCrestForefootPrepareAcross();

  // Each cleft in the foot's own plan (along, across), mm, moved back by
  // half the forefoot's own height at the cleft: the web's margin radius.
  const points: [number, number][] = HUMAN_FOOT_PRIOR_PRIOR.clefts.map(
    (c: readonly [number, number]): [number, number] => [
      (c[1] - HUMAN_FOOT_PRIOR_PRIOR.ankle[1]) * frame.B,
      (c[0] - HUMAN_FOOT_PRIOR_PRIOR.ankle[0]) * frame.L -
        0.5 * height(input.depth(c[0]), across(c[0]), c[1]) * frame.L,
    ],
  );

  // Least squares line through them: along = my + slope (across - mx).
  const n: number = points.length;
  const mx: number =
    points.reduce((s: number, p: [number, number]): number => s + p[0], 0) /
    n;
  const my: number =
    points.reduce((s: number, p: [number, number]): number => s + p[1], 0) /
    n;
  let sxx: number = 0;
  let sxy: number = 0;
  for (const p of points) {
    sxx += (p[0] - mx) ** 2;
    sxy += (p[0] - mx) * (p[1] - my);
  }
  const slope: number = sxy / sxx;

  // The yaw axis stands PIVOT breadths beyond the lateral border, on that line.
  const c: number = Math.cos(HUMAN_FOOT_PRIOR_PRIOR.yaw);
  const s: number = Math.sin(HUMAN_FOOT_PRIOR_PRIOR.yaw);
  function plan(along: number, across: number): AutoMovieVector3Tuple {
    return [along * c - across * s, 0, along * s + across * c];
  }
  const reach: number =
    (1 - HUMAN_FOOT_PRIOR_PRIOR.ankle[1] + PIVOT) * frame.B;
  const o: AutoMovieVector3Tuple = plan(my + slope * (reach - mx), reach);
  const yaw: number = Math.atan(-slope);
  const square: number = yaw * reach;

  return {
    origin: [o[0], frame.ring, o[2]],
    lateral: plan(0, 1),
    back: plan(-1, 0),
    yaw,
    square,
    yawLever: reach,
    turnLever: frame.ring,
    end: square + (Math.PI / 2) * frame.ring,
  };
}

/**
 * The dorsum's height over the floor at a cleft's own across place, foot
 * lengths. The forefoot's dorsal arc runs from the crest, where its tangent
 * is level, to the lateral border, where it stands upright: a quarter, so its
 * height at an across place is the quarter ellipse's through the crest's
 * height and the border's,
 * `y = y_l + (y_c - y_l) sqrt(1 - x^2)`, `x = (u - u_c) / (1 - u_c)`; a cleft
 * on the crest's medial side reads the crest's own height.
 * Parameter crest: The crest's height at the cleft's place along the foot, foot lengths.
 * Parameter uc: The crest's across place at the cleft, in foot breadths.
 * Parameter u: The cleft's across place, foot breadths.
 */
function height(crest: number, uc: number, u: number): number {
  const yl: number = humanFootLateralForefootRingHeight();
  const x: number = Math.min(1, Math.max(0, (u - uc) / (1 - uc)));

  return yl + (crest - yl) * Math.sqrt(1 - x * x);
}

/**
 * The yaw axis beyond the lateral border, in foot breadths. Convention: far enough that no plane of the fan meets the foot.
 */
const PIVOT: number = 1;
