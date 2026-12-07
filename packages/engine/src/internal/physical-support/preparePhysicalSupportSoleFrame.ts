import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";

export function preparePhysicalSupportSoleFrame(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
  limb: number,
): (
  sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
  at?: IAutoMovieVector3,
) => AutoMovieEnginePhysicalPlanarPolygon.IFrame {
  const index: number = physicalSegmentIndex(profile, bone);
  return (
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    at?: IAutoMovieVector3,
  ): AutoMovieEnginePhysicalPlanarPolygon.IFrame => {
    const rotation: IAutoMovieQuaternion =
    state.seating?.[bone]?.anchor?.rotation ??
    sense.segments[index]!.rotation();
    const turned: IAutoMovieVector3 = rotateVector(
      multiply(
        rotation,
        inverse(sense.targets[bone]!.rotation),
      ),
      { x: 0, y: 0, z: 1 },
    );
    const length: number = Math.hypot(turned.x, turned.z);
    const origin: IAutoMovieVector3 = at ?? sense.actual(limb);
    return {
    origin: { x: origin.x, z: origin.z },
    forward:
      length > 0
        ? { x: turned.x / length, z: turned.z / length }
        : { x: 0, z: 1 },
  };
  };
}
