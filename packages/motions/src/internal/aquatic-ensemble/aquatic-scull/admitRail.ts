import { AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanAquatic, IAutoMovieVector3, AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IContact as IAquaticPropContact } from "../../aquatic-support/aquatic-prop/IContact";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import type { IScullStretcher as IPrepareScullStationScullStretcher } from "../prepare-scull-station/IScullStretcher";
import { SIDES } from "./SIDES";
import { band as sitPlaceBand } from "../../vehicle-transfers/sit-place/band";

/**
 * Intersect both legs' reach along the actual modeled rail; stop short of knee
 * lock.
 */
export function admitRail(
  context: AquaticPostureContext,
  station: IAutoMovieMotionHumanAquatic.Station,
  seat: IAquaticPropContact,
  slide: IAquaticPropContact,
  sitting: ReturnType<typeof seatedPrepareRoot>,
  center: IAutoMovieVector3,
  stretcher: (side: AutoMovieHumanSide) => IPrepareScullStationScullStretcher,
): number {
  const { body } = context;
  const heading = humanPostureHeadingAngles(seat.world.rotation);
  const root: IAutoMovieVector3 = sitting(center, heading);
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    slide.world.rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  let travel: number = slide.affordance.travel ?? 0;
  for (const [side] of SIDES) {
    const foot = stretcher(side);
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(
        seat.world.rotation,
        body.rest[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftUpperLeg
            : AutoMovieEngineBoneIndex.rightUpperLeg
        ]!,
      ),
    );
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hip,
      foot.ankle,
    );
    const squared: number = AutoMovieEngineVector3.dot(from, from);
    const [near, far] = sitPlaceBand(body, side);
    if (squared < near ** 2 || squared >= far ** 2)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "station",
        value: station,
        reason: `the ${side} leg cannot fit its foot stretcher at the catch`,
        fix: "choose a shell station with foot stretchers in the performer's seated reach",
      });
    const projected: number = AutoMovieEngineVector3.dot(from, along);
    travel = Math.min(
      travel,
      Math.sqrt(far ** 2 - squared + projected ** 2) - projected,
    );
  }
  return travel;
}
