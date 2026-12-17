import type {
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanHeadAttachmentLandmarks,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanLoftApertureEvaluate } from "../../loft-sampling/loft-aperture/humanLoftApertureEvaluate";
import { humanHeadEyeMargin } from "../head-eye-margin/humanHeadEyeMargin";
import { humanHeadMedianProfileProfileAt } from "../head-median-profile/humanHeadMedianProfileProfileAt";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/**
 * Publish the head's attachment sites in calibration millimetres.
 *
 * The glabella is the most anterior profile point over the eye line in its 45
 * mm forehead window. Nasion is the same generating nasofrontal landmark that
 * owns n-sn, not the deepest nasofrontal point (sellion). Ear roots are
 * absent until the realized ear module can publish their actual shared
 * boundary.
 */
export function humanHeadAnchorsOf(
  plan: IAutoMovieHumanHeadLayout,
  eyes: readonly IAutoMovieHumanEyeSeat[],
): IAutoMovieHumanHeadAttachmentLandmarks {
  if (
    plan.scale <= 0
  )
    throw new Error(
      "Head attachment observation needs a positive scale",
    );
  if (plan.eye + PITCH * plan.scale <= plan.eye)
    throw new Error(
      "Head attachment profile has no representable sampling height above the eye",
    );
  const points: [number, number, number][] = [];
  // Iterate in world offsets: an extreme scale cannot make the loop's
  // increment disappear through floating-point rounding at a tall eye.
  for (let offset: number = -6; offset <= 45; offset += PITCH) {
    const y: number = plan.eye + offset * plan.scale;
    const x: number = humanHeadMedianProfileProfileAt(plan, y);
    if (Math.abs(x) === Infinity || Math.abs(y) === Infinity)
      throw new Error(
        `Head attachment profile overflows at eye offset ${offset} mm`,
      );
    points.push([x, y, 0]);
  }
  // The fixed offset window includes the eye line, so the forehead
  // search is nonempty. Its sampling limitation is independent of n.
  const forehead: [number, number, number][] = points.filter(
    (p: [number, number, number]): boolean => p[1] >= plan.eye,
  );
  const glabella: [number, number, number] = forehead.reduce(
    (
      a: [number, number, number],
      b: [number, number, number],
    ): [number, number, number] => (b[0] > a[0] ? b : a),
  );
  const nasion: [number, number, number] = [
    plan.landmarks.nasion[0],
    plan.landmarks.nasion[1],
    0,
  ];

  /**
   * Both canthi of the planned margin, before lid tessellation.
   */
  function canthi(
    side: "left" | "right",
    sign: 1 | -1,
  ): { inner: [number, number, number]; outer: [number, number, number] } {
    const eye: IAutoMovieHumanEyeSeat | undefined = eyes.find(
      (item: IAutoMovieHumanEyeSeat): boolean => item.side === side,
    );
    if (eye === undefined)
      throw new Error(
        `Head attachment observation has no ${side} globe frame`,
      );
    const margin: IAutoMovieHumanLoftAperture =
      humanHeadEyeMargin(
        plan,
        HUMAN_HEAD_PRIOR_PRIOR.face,
        eye,
        plan[side],
        sign,
      );
    const phases = plan[side].canthalPhases;
    if (phases !== undefined) {
      const at = (phase: number): [number, number, number] => {
        const p: number[] = humanLoftApertureEvaluate(margin, phase);
        return [p[0]!, p[1]!, p[2]!];
      };
      return { inner: at(phases[0]), outer: at(phases[1]) };
    }
    let outer: [number, number, number] = [0, 0, 0];
    let inner: [number, number, number] = [0, 0, Infinity];
    for (let i: number = 0; i < PHASES; i++) {
      const p: number[] = humanLoftApertureEvaluate(
        margin,
        (2 * Math.PI * i) / PHASES,
      );
      if (Math.abs(p[2]!) > Math.abs(outer[2])) outer = [p[0]!, p[1]!, p[2]!];
      if (Math.abs(p[2]!) < Math.abs(inner[2])) inner = [p[0]!, p[1]!, p[2]!];
    }
    return { inner, outer };
  }
  const left = canthi("left", 1);
  const right = canthi("right", -1);
  return {
    vertex: [plan.centre, plan.vertex, 0],
    glabella,
    nasion,
    exocanthion: { left: left.outer, right: right.outer },
    endocanthion: { left: left.inner, right: right.inner },
  };
}

/**
 * Profile pitch in world mm, converted once per offset to calibration mm.
 */
const PITCH: number = 0.25;

/**
 * Phases per complete planned margin, preserving its existing observation
 * convention.
 */
const PHASES: number = 720;
