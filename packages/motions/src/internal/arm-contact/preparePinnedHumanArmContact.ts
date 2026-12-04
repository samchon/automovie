import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "../../posture/internal/HumanArmTrajectoryPairs";
import {
  prepareHumanContactFreedomHeld,
} from "../../posture/internal/prepareHumanContactFreedomHeld";
import { prepareResolveHumanArmChain } from "../../posture/internal/prepareResolveHumanArmChain";

/*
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
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
): (q: readonly number[]) => boolean {
  const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
  if (
    site === undefined ||
    site.on !== undefined ||
    site.rotation === undefined ||
    site.freedom === undefined
  )
    return (): boolean => true;
  const { rotation, freedom }: HumanArmTrajectoryModel.ISite = site;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const resolve: ReturnType<ReturnType<typeof prepareResolveHumanArmChain>> =
    prepareResolveHumanArmChain(setup)(frame);
  const held: ReturnType<typeof prepareHumanContactFreedomHeld> =
    prepareHumanContactFreedomHeld(freedom);
  return (q: readonly number[]): boolean => {
    const hand: IAutoMovieQuaternion = resolve(q).hand;
    return (
      HumanArmTrajectoryPairs.angle(hand, held(rotation, hand)) <=
      AutoMovieEngineRomTolerance
    );
  };
}
