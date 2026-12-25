import type {
  IAutoMovieHumanInput,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCanonicalBodyDimensions } from "../canonical-body/canonical-body/humanCanonicalBodyDimensions";
import type { IHumanParameterRig } from "./IHumanParameterRig";
import type { IHumanRigPlacement } from "./IHumanRigPlacement";
import { humanCalibrationRig } from "./humanCalibrationRig";
import { humanFinding } from "./humanFinding";

type IRig = IHumanParameterRig;
type IPoint = IAutoMovieVector3;
type IObservation = IAutoMovieHumanInput.IObservation;

/**
 * Calibrate the skeleton of a placed person.
 *
 * A generated subject has one native calibration. The T drawing straightens those same
 * stations. A tape that was not taken stays out of the observation record.
 */
export function humanParameterRig(
  placement: IHumanRigPlacement,
): IAutoMovieResult<IRig, ReturnType<typeof humanFinding>, null> {
  const calibrated = humanCalibrationRig(
    placement.anatomy.bones,
    "human.skeleton",
  );
  if (!calibrated.success) return calibrated;
  const { skeleton, bind, canonical } = calibrated.value;
  const dimensions = humanCanonicalBodyDimensions(placement, 1 / 1000);
  // Straightening restores the feet's native orientation. Apply the same
  // ankle translation to the measured heel and ball planes.
  const observations = dimensions.map((bone, index): IObservation => {
    const station = canonical[index]!;
    const translate = (v: IPoint): IPoint => ({
      x: station.center.x + (v.z - bone.position.z),
      y: station.center.y + (v.y - bone.position.y),
      z: station.center.z + (v.x - bone.position.x),
    });
    return {
      ...station, radius: bone.radius,
      ...(bone.section ? { section: bone.section } : {}),
      ...(bone.wristRadius === undefined ? {} : { wristRadius: bone.wristRadius }),
      ...(bone.heel ? { foot: {
        heel: translate(bone.heel),
        heelMiddle: translate(bone.heelMiddle!),
        ballMiddle: translate(bone.ballMiddle!),
        heelBreadth: bone.heelBreadth!,
        ballBreadth: bone.ballBreadth!,
      } } : {}),
    };
  });
  return {
    success: true,
    value: { skeleton, bind, measures: placement.measures, observations },
  };
}
