import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { prepareHumanJoinWidths } from "../prepareHumanJoinWidths";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";

/** Read the actual blend widths in millimetres, including local refinement. */
export function resolveHumanJoinWidths(
  source: Readonly<Record<string, IHumanSkinSketch>>,
  side: "left" | "right" = "left",
  measure: ReturnType<typeof prepareHumanJoinWidths> = prepareHumanJoinWidths(source),
): IHumanJoinWidths {
  const own = (radius: IHumanSkinNode.IRadius): number => measure(radius, side).effective;
  const common = (radius: IHumanSkinNode.IRadius): number => measure(radius, "both").effective;
  // An isolated head or limb has no widths for unrelated joins. Read
  // each round only where it is used. The measurer caches by side and join.
  // The groin joins the two legs before they meet the pelvic floor.
  // Its round and the enclosing hip round each span both sides.
  return {
    get neck() { return common(HUMAN_SKIN_JOINS.neck); },
    get shoulder() { return own(HUMAN_SKIN_JOINS.shoulder); },
    get hip() { return common(HUMAN_SKIN_JOINS.hip); },
    get groin() { return common(HUMAN_SKIN_JOINS.groin); },
    get ankle() { return own(HUMAN_SKIN_JOINS.ankle); },
    get ear() { return own(HUMAN_SKIN_JOINS.ear); },
    get earCut() { return own(HUMAN_SKIN_JOINS.earCut); },
    get nose() { return common(HUMAN_SKIN_JOINS.nose); },
    get columella() { return common(HUMAN_SKIN_JOINS.columella); },
    get noseWing() { return own(HUMAN_SKIN_JOINS.noseWing); },
    get nostrilCut() { return own(HUMAN_SKIN_JOINS.nostrilCut); },
    get lips() { return common(HUMAN_SKIN_JOINS.lips); },
    get lids() { return own(HUMAN_SKIN_JOINS.lids); },
    get thumb() { return own(HUMAN_SKIN_JOINS.thumb); },
    get fingers() { return own(HUMAN_SKIN_JOINS.fingers); },
    get toes() { return own(HUMAN_SKIN_JOINS.toes); },
    nailOf: (name: string): number => own(HUMAN_SKIN_JOINS.nail(name)),
  };
}
