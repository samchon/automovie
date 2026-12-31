import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import type { IHumanTongueLaw } from "./IHumanTongueLaw";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { swapSkinJointSide } from "./swapSkinJointSide";

/**
 * Weigh the tongue by its chain of joints and the margins that ride on them.
 *
 * One section follows one turn, so the chain shares a section by its station
 * alone. From joint to joint the skin passes over between the middles of the
 * spans on either side. The root end stays on the floor of the mouth, and the
 * skin before it stretches up to the body's joint when the root slides out.
 *
 * A margin takes its parent's share, from none on the midline to all of it on
 * the edge of the section. A point follows at most two joints of the chain and
 * two margins of its own side.
 *
 * @param back Root position in millimetres.
 * @param length Root-to-tip length in millimetres.
 * @param sections Rest sections ordered from the root to the tip.
 * @param joints The law's joints. The midline ones are the chain, in order.
 * @returns Weights at a rest point in metres. They add up to one.
 */
export function prepareHumanTongueWeights(
  back: number,
  length: number,
  sections: readonly IHumanTongueSection[],
  joints: readonly IHumanTongueLaw.IJoint[],
): IHumanTongueRig["weigh"] {
  const chain: IHumanTongueLaw.IJoint[] = joints.filter(
    ({ lateral }) => lateral === 0,
  );
  const links: ILink[] = chain.map(({ helper, station }, i): ILink => {
    const before: number | undefined = chain[i - 1]?.station;
    const after: number | undefined = chain[i + 1]?.station;
    const margin: string | undefined =
      joints.find(({ lateral, parent }) => lateral !== 0 && parent === helper)?.helper;
    return {
      helper,
      margins: margin === undefined ? undefined : [margin, swapSkinJointSide(margin)],
      from: before === undefined ? 1 : (before + station) / 2,
      to: after === undefined ? 0 : before === undefined ? after : (station + after) / 2,
    };
  });
  // All points of a floor ring reconstruct the same share, even if
  // conversion to metres and back rounded the authored station.
  let previous: number | undefined;
  let half: number = 0;
  return (point: readonly number[]): Map<string, number> => {
    const share: number = (1000 * point[0]! - back) / length;
    if (share !== previous) {
      half = readHumanTongueSection(sections, share, "half");
      previous = share;
    }
    const across: number = 1000 * point[2]!;
    const edge: number = half === 0
      ? 0
      : AutoMovieGeometryUnitStepOperations.smootherstepClamped(
          Math.abs(across) / half,
        );
    const weights: Map<string, number> = new Map();
    const add = (joint: string, weight: number): void => {
      if (weight > 0) weights.set(joint, weight);
    };
    let held: number = 1;
    let holder: ILink | undefined = undefined;
    const settle = (next: number): void => {
      const own: number = held - next;
      const margin: string | undefined = holder?.margins?.[across < 0 ? 0 : 1];
      add(
        holder?.helper ?? "tongueBase",
        margin === undefined ? own : own * (1 - edge),
      );
      if (margin !== undefined) add(margin, own * edge);
      held = next;
    };
    for (const link of links) {
      settle(
        AutoMovieGeometryUnitStepOperations.smootherstepClamped(
          (link.from - (1 - share)) / (link.from - link.to),
        ),
      );
      holder = link;
    }
    settle(0);
    return weights;
  };
}

/** One joint of the chain, by distances back from the tip as shares of the length. */
interface ILink {
  helper: string;

  /** The person's left and right margin that ride on it. */
  margins: readonly [left: string, right: string] | undefined;

  /** Where the skin begins to follow it, coming from the root. */
  from: number;

  /** Where the skin follows it or the joints after it alone. */
  to: number;
}
