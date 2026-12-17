import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";

export function preparePhysicalDisturbanceFollowSwingAt(
  swings: readonly AutoMovieCorePhysicalDisturbanceFollow.ISwing[],
  limb: number,
  bone: string,
): (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const own = swings.filter(
    (swing: AutoMovieCorePhysicalDisturbanceFollow.ISwing): boolean => swing.limb === limb,
  );
  const after: (t: number) => number =
    prepareFirstAfter(own.length, (index: number): number => own[index]!.start);
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState => {
    const swing: AutoMovieCorePhysicalDisturbanceFollow.ISwing | undefined = own[after(t) -
      1];
    if (swing === undefined) throw new Error(`No swing of ${bone}.`);
    return swing.at(t);
  };
}
