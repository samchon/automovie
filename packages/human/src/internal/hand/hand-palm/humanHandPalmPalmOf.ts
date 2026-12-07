import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandPalm,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanLimbFrame } from "../../kinematics/limb-frame/humanLimbFrame";
import { humanLimbFrameLayers } from "../../kinematics/limb-frame/humanLimbFrameLayers";
import { humanHandSideReflect } from "../hand-side/humanHandSideReflect";
import { humanHandSideSidedFrame } from "../hand-side/humanHandSideSidedFrame";
import { humanHandVectorMean } from "../hand-vector/humanHandVectorMean";
import { humanPalmReliefRing } from "../palm-relief/humanPalmReliefRing";

/** The palm's chain, its sections square to the hand's axis. */
export function humanHandPalmPalmOf(
  hand: IAutoMovieHumanHandForm,
  map: IAutoMovieHumanHandPalm.PalmOfMap,
  side: "left" | "right",
  sign: 1 | -1,
): IAutoMovieLoftChain {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const along: AutoMovieVector3Tuple = [...prior.along];
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    along,
    -1,
  );

  // Each section carries the palm's reliefs in the form's axes before the
  // hand's map; the palm starts at its most proximal section.
  const start: number = Math.min(
    ...hand.palmRings.map(
      (ring: readonly AutoMovieVector3Tuple[]): number => ring[0]![0],
    ),
  );
  const samples: IAutoMovieHumanLimbFrame.ISample[] = hand.palmRings.map(
    (
      ring: readonly AutoMovieVector3Tuple[],
    ): IAutoMovieHumanLimbFrame.ISample => {
      const points: AutoMovieVector3Tuple[] = humanPalmReliefRing(
        hand.digits,
        ring,
        start,
      ).map((q: AutoMovieVector3Tuple): AutoMovieVector3Tuple => map(q));
      const c: AutoMovieVector3Tuple = [
        humanHandVectorMean(points, 0),
        humanHandVectorMean(points, 1),
        humanHandVectorMean(points, 2),
      ];
      const frame: IAutoMovieLoftSectionFrame = humanLimbFrame(
        c,
        normal,
        [...prior.through],
      );
      return {
        station: -AutoMovieEngineSolidVector.dot(c, along),
        frame: humanHandSideSidedFrame(frame, sign),
        ring: humanHandSideReflect(points, sign),
      };
    },
  );
  const first: number = samples[0]!.station;
  return {
    name: `hand.${side}.1`,
    basis: "spline",
    order: prior.palmSection.order,
    samples: prior.palmSection.samples,
    rule: "arclength",
    layers: humanLimbFrameLayers(
      samples.map(
        (
          s: IAutoMovieHumanLimbFrame.ISample,
        ): IAutoMovieHumanLimbFrame.ISample => ({
          ...s,
          station: s.station - first,
        }),
      ),
      prior.palmSection.order,
    ),
  };
}
