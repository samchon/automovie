import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareResolveHumanArmChain } from "../arm-placement/prepareResolveHumanArmChain";
import type { IContext as IHumanArmTrajectoryModelContext } from "../arm-trajectory/human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../arm-trajectory/human-arm-trajectory-model/ISite";
import { angle as humanArmTrajectoryPairsAngle } from "../arm-trajectory/human-arm-trajectory-pairs/angle";
import {
  prepareHumanContactFreedomHeld,
} from "../contact-freedom/prepareHumanContactFreedomHeld";

/**
 * Whether an arm at a frame holds the hand's frame its site asks: no site,
 * a site on another arm, one that asks no attitude or one that declares no
 * freedom asks nothing of it; otherwise the hand's world rotation is the
 * site's, turned with the hand by the site's free turns
 * (`humanContactFreedomHeld`), to `HumanArmTrajectoryTerms.TURN`.
 * Parameter c: The trajectory's context.
 * Parameter a: The arm.
 * Parameter k: The frame.
 * Returns: The reader of whether the frame keeps the held contact's frame, at
 * the arm's coordinates there.
 */
export function preparePinnedHumanArmContact(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
): (q: readonly number[]) => boolean {
  const site: IHumanArmTrajectoryModelSite | undefined = c.sites[a]![k];
  if (
    site === undefined ||
    site.on !== undefined ||
    site.rotation === undefined ||
    site.freedom === undefined
  )
    return (): boolean => true;
  const { rotation, freedom }: IHumanArmTrajectoryModelSite = site;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const resolve: ReturnType<ReturnType<typeof prepareResolveHumanArmChain>> =
    prepareResolveHumanArmChain(setup)(frame);
  const held: ReturnType<typeof prepareHumanContactFreedomHeld> =
    prepareHumanContactFreedomHeld(freedom);
  return (q: readonly number[]): boolean => {
    const hand: IAutoMovieQuaternion = resolve(q).hand;
    return (
      humanArmTrajectoryPairsAngle(hand, held(rotation, hand)) <=
      AutoMovieEngineRomTolerance
    );
  };
}
