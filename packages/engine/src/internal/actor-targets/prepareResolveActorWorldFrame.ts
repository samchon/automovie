import type { IAutoMovieActorContext, IAutoMovieActorWorldFrame, IAutoMovieMotion, IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { actorContextWorldFrame } from "../actor-synthesis/actorContextWorldFrame";
import { prepareSampleRoot } from "../keyframes/motionSampling";
import { multiply, rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";

export function prepareResolveActorWorldFrame(
  context: IAutoMovieActorContext,
  motion: IAutoMovieMotion | undefined,
): (t: number) => IAutoMovieActorWorldFrame | null {
  if (motion === undefined) return (): null => null;
  const staged: IAutoMovieActorWorldFrame = actorContextWorldFrame(context);
  const rootAt: (t: number) => IAutoMovieTransform | null =
    prepareSampleRoot(motion);
  return (t: number): IAutoMovieActorWorldFrame | null => {
    const root: IAutoMovieTransform | null = rootAt(t);
    if (root === null) return null;
    const rotation: IAutoMovieQuaternion = multiply(
      staged.rotation,
      root.rotation,
    );
    const forward: IAutoMovieVector3 = rotateVector(
      rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return {
      position: add(
        staged.position,
        rotateVector(
          staged.rotation,
          root.translation,
        ),
      ),
      rotation,
      facingDeg: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
    };
  };
}
