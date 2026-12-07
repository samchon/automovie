import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";

export function preparePhysicalDisturbanceFollowSwingAt(
  swings: readonly AutoMovieEnginePhysicalDisturbanceFollow.ISwing[],
  limb: number,
  bone: string,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const own = swings.filter((swing: AutoMovieEnginePhysicalDisturbanceFollow.ISwing): boolean => swing.limb === limb);
  const after: (t: number) => number =
    prepareFirstAfter(
      own.length,
      (index: number): number => own[index]!.start,
    );
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
    const swing: AutoMovieEnginePhysicalDisturbanceFollow.ISwing | undefined = own[after(t) - 1];
    if (swing === undefined) throw new Error(`No swing of ${bone}.`);
    return swing.at(t);
  };
}
