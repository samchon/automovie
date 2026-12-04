import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import type { IHumanCustodyReboundBall } from "./IHumanCustodyReboundBall";

/** Bind a spherical bounce's friction and rotational inertia before placement. */
export function prepareHumanCustodyReboundBall(
  body: IAutoMovieMotionHumanProp["body"],
  sphere: IAutoMovieMotionPropLaunch.ISphere,
): (lift: number) => IHumanCustodyReboundBall {
  const friction: number =
    sphere.tangentialFriction ?? body?.kineticFriction ?? body?.friction ?? 0;
  const gyration: number = body?.contact?.gyration ?? 2 / 5;
  return (lift: number): IHumanCustodyReboundBall => ({
    lift,
    friction,
    gyration,
  });
}
