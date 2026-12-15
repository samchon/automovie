import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionRide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { prepareBalance } from "./prepareBalance";

/**
 * Prepare a root at a fixed pose in the site's frame.
 */
export function ridePrepareBase(
  props: Omit<IAutoMovieMotionRide.IBase, "site">,
): (site: IAutoMovieMotionFrameSample) => IAutoMovieMotionRide.IResult {
  const { share, gravity } = props;
  const position: IAutoMovieVector3 = { ...props.offset.position };
  const rotation: IAutoMovieQuaternion = { ...props.offset.rotation };
  const balance: ReturnType<typeof prepareBalance> = prepareBalance(
    share,
    gravity,
  );
  return (
    site: IAutoMovieMotionFrameSample,
  ): IAutoMovieMotionRide.IResult => {
    const frame: IAutoMovieRigidTransform = site.transform;
    const root: IAutoMovieRigidTransform = {
      position: AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, position),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(frame.rotation, rotation),
    };
    return balance(root, site.acceleration);
  };
}
