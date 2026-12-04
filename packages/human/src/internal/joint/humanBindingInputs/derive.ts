import type { IAutoMovieHumanBindingInputs, IAutoMovieHumanBodyCalibration, IAutoMovieHumanChainRings, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral } from "@automovie/interface";
import { AutoMovieHumanCrotchBinding } from "../../../skeleton/AutoMovieHumanCrotchBinding";
import { AutoMovieHumanJointCentres } from "../../../skeleton/AutoMovieHumanJointCentres";
import { AutoMovieHumanJointTurn } from "../../../skeleton/AutoMovieHumanJointTurn";
import { AutoMovieHumanNeutral } from "../../../skeleton/AutoMovieHumanNeutral";

import { rings } from "./rings";

export function derive(
  calibration: IAutoMovieHumanBodyCalibration,
  scale: number,
): IAutoMovieHumanBindingInputs.IInputs {
  const joints: IAutoMovieHumanJointCentres.IJoint[] =
    AutoMovieHumanJointCentres.derive(calibration);
  const skin: IAutoMovieHumanChainRings[] = rings(calibration, null);

  // The neutral reads the body's level chains from the rings already sampled
  // for binding at the same stations and phases.
  const neutralRings: IAutoMovieHumanChainRings[] = skin.filter(
    (ring: IAutoMovieHumanChainRings): boolean =>
      AutoMovieHumanNeutral.LEVEL.test(ring.chain),
  );
  const neutral: IAutoMovieHumanNeutral.IOutput =
    AutoMovieHumanNeutral.derive(neutralRings, joints);
  return {
    scale,
    stature: calibration.stature,
    joints,
    rings: skin,
    neutral,
    turns: AutoMovieHumanJointTurn.derive(neutral, joints),
    crotch: AutoMovieHumanCrotchBinding.height(calibration, scale),
    lips:
      calibration.mouth === undefined ||
      !calibration.apertures.some(
        (a: IAutoMovieHumanBodyCalibration["apertures"][number]): boolean =>
          a.name === "mouth",
      )
        ? null
        : {
            contact: calibration.mouth.contact.map(
              (y: number): number => y * scale,
            ),
            width: calibration.mouth.width * scale,

            // Past the cheilia the cheek's skin between the maxilla and the
            // mandible's body takes the jaw's turn: half the stomion's
            // height over the menton. The jaw's own ramp, a 7 mm half,
            // stretched the skin round the commissure more than three times
            // under a 20 mm opening on every person.
            wide:
              ((calibration.mouth.stomion - calibration.mouth.menton) / 2) *
              scale,
          },
  };
}
