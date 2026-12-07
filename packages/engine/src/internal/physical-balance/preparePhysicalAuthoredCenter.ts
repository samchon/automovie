import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAuthoredCaptureProfile } from "./IAuthoredCaptureProfile";
import type { IAuthoredCaptureSense } from "./IAuthoredCaptureSense";
import { add, scale } from "../vectors/vector3";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";

/** Prepare the authored centre of mass in world metres, including the landed root offset. */
export function preparePhysicalAuthoredCenter(
  profile: IAuthoredCaptureProfile,
): (
  sense: IAuthoredCaptureSense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
) => IAutoMovieVector3 {
  const segments = profile.segments.map(
    (segment: IAutoMoviePhysicalSegment) => ({
      bone: segment.bone,
      weight: segment.mass / profile.mass,
      center: preparePhysicalSupportPoint(
        segment.centerOfMass,
      ),
    }),
  );
  return (sense, state) => {
    const offset: IAutoMovieVector3 = state.rootOffset ?? { x: 0, y: 0, z: 0 };
    const authored: IAutoMovieVector3 =
      sense.command?.center ??
      segments.reduce(
        (sum: IAutoMovieVector3, segment): IAutoMovieVector3 =>
          add(
            sum,
            scale(
              segment.center(sense.targets[segment.bone]!),
              segment.weight,
            ),
          ),
        { x: 0, y: 0, z: 0 },
      );
    return add(authored, offset);
  };
}
