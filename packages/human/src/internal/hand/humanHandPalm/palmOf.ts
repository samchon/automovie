import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmPrior, IAutoMovieHumanHandForm, IAutoMovieHumanHandPalm, IAutoMovieHumanLimbFrame, IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanHandSide } from "../../../generation/AutoMovieHumanHandSide";
import { AutoMovieHumanHandVector } from "../../../generation/AutoMovieHumanHandVector";
import { AutoMovieHumanLimbFrame } from "../../../generation/AutoMovieHumanLimbFrame";
import { AutoMovieHumanPalmRelief } from "../../../generation/AutoMovieHumanPalmRelief";

export function palmOf(
  hand: IAutoMovieHumanHandForm,
  map: IAutoMovieHumanHandPalm.PalmOfMap,
  side: "left" | "right",
  sign: 1 | -1,
): IAutoMovieLoftChain {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    AutoMovieHumanArmPrior.PRIOR.hand;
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
      const points: AutoMovieVector3Tuple[] = AutoMovieHumanPalmRelief.ring(
        hand.digits,
        ring,
        start,
      ).map((q: AutoMovieVector3Tuple): AutoMovieVector3Tuple => map(q));
      const c: AutoMovieVector3Tuple = [
        AutoMovieHumanHandVector.mean(points, 0),
        AutoMovieHumanHandVector.mean(points, 1),
        AutoMovieHumanHandVector.mean(points, 2),
      ];
      const frame: IAutoMovieLoftSectionFrame = AutoMovieHumanLimbFrame.frame(
        c,
        normal,
        [...prior.through],
      );
      return {
        station: -AutoMovieEngineSolidVector.dot(c, along),
        frame: AutoMovieHumanHandSide.sidedFrame(frame, sign),
        ring: AutoMovieHumanHandSide.reflect(points, sign),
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
    layers: AutoMovieHumanLimbFrame.layers(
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
