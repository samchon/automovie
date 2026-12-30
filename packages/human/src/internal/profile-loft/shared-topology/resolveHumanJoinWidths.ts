import { HUMAN_SKIN_JOINS as joins } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { prepareHumanJoinWidths } from "../prepareHumanJoinWidths";

/**
 * Physical join widths (in mm) declared by `HUMAN_SKIN_ASSEMBLY` via `share * sketch.half`.
 */
export interface IHumanJoinWidths {
  readonly neck: number;
  readonly shoulder: number;
  readonly hip: number;
  readonly groin: number;
  readonly ankle: number;
  readonly ear: number;
  readonly earCut: number;
  readonly nose: number;
  readonly columella: number;
  readonly noseWing: number;
  readonly nostrilCut: number;
  readonly lips: number;
  readonly lids: number;
  readonly thumb: number;
  readonly fingers: number;
  readonly toes: number;
  readonly nailOf: (nailName: string) => number;
}

/** Read the actual blend widths in millimetres, including local refinement. */
export function resolveHumanJoinWidths(
  source: Readonly<Record<string, IHumanSkinSketch>>,
  side: "left" | "right" = "left",
  measure: ReturnType<typeof prepareHumanJoinWidths> = prepareHumanJoinWidths(source),
): IHumanJoinWidths {
  const own = (radius: IHumanSkinNode.IRadius): number => measure(radius, side).effective;
  const common = (radius: IHumanSkinNode.IRadius): number => measure(radius, "both").effective;
  // The groin joins the two legs before they meet the pelvic floor.
  // Its round and the enclosing hip round each span both sides.
  return {
    neck: common(joins.neck),
    shoulder: own(joins.shoulder),
    hip: common(joins.hip),
    groin: common(joins.groin),
    ankle: own(joins.ankle),
    ear: own(joins.ear),
    earCut: own(joins.earCut),
    nose: common(joins.nose),
    columella: common(joins.columella),
    noseWing: own(joins.noseWing),
    nostrilCut: own(joins.nostrilCut),
    lips: common(joins.lips),
    lids: own(joins.lids),
    thumb: own(joins.thumb),
    fingers: own(joins.fingers),
    toes: own(joins.toes),
    nailOf: (name: string): number => own(joins.nail(name)),
  };
}
