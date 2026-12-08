import type { IAutoMovieHumanF1Placing } from "@automovie/interface";

import type { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";
import { HUMAN_F1_PLACEMENT_ARTICULATED } from "../f1-placement/HUMAN_F1_PLACEMENT_ARTICULATED";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_CENTRES_ANCHORS } from "./HUMAN_F1_CENTRES_ANCHORS";
import { humanF1CentresJoint } from "./humanF1CentresJoint";
import { humanF1CentresPlaced } from "./humanF1CentresPlaced";

/**
 * One centre's inventory row: its kind by the placing table, and its generating rule.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A point at its segment's origin is a joint centre when the segment is articulated and a landmark origin otherwise; any other point is an authored datum whose rule is stated by its frame and role.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Kind from the table, rule from one ordered list of cases.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unknown point is refused; a datum with no law yet is named unresolved in its rule.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure description coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanF1CentresDescribe(name: string): AutoMovieHumanF1Centres.ICentre {
  const point: IAutoMovieHumanF1Placing.IPlaced = humanF1CentresPlaced(name);
  const origin: boolean = point.local.every((x: number): boolean => x === 0);
  const frame: string = point.frame;
  const parent: string | null = humanF1CentresJoint(
    HUMAN_F1_PLACING_CHAIN,
    frame,
  ).parent;
  if (origin && HUMAN_F1_PLACEMENT_ARTICULATED.includes(frame))
    return {
      name,
      frame,
      kind: "joint",
      source: "the reference rig's bind joint, the origin of `" + frame + "` in the chain",
      rule:
        frame === "humerus"
          ? "held in the thorax's frame; a shoulder breadth (biacromial, ANSUR II) would move it, unresolved on f1 (no acromion)"
          : frame === "femur"
            ? "half `hipJointCentreBreadth` lateral of the hip centres' midpoint in the pelvis's frame (AutoMovieHumanHipSupportPlacement)"
            : parent === "hand" || parent === "foot"
              ? "its stored offset in the " + parent + "'s frame spread along the " + parent + "'s axis by its length ratio and across by its breadth ratio (AutoMovieHumanF1SegmentLengths)"
              : "its parent's joint centre plus the segment's length along the stored bone direction in the parent's frame (AutoMovieHumanF1SegmentLengths.chain)",
    };
  if (origin)
    return {
      name,
      frame,
      kind: "origin",
      source: "a landmark origin of the segment frames (AutoMovieHumanF1Frames)",
      rule: "the origin of `" + frame + "` by its landmark definition; its offset in its parent's frame is a trunk length or a skin attachment",
    };
  const anchor: string | undefined = HUMAN_F1_CENTRES_ANCHORS[name];
  const end: RegExpMatchArray | null = name.match(/^([a-z]+)End$/);
  const rule: string =
    anchor !== undefined
      ? "the `" + anchor + "` joint centre plus f1's offset from it in the " + frame + "'s frame (provisional offset law, `local`)"
      : end !== null && frame.endsWith(".distal")
        ? "on the distal bone's axis at the distal length: the pad centre `" + end[1] + "Pad` plus 4 mm, scaled with the bone (a toe's with the foot's length)"
        : frame === "hand" || frame === "foot"
          ? "its stored point in the " + frame + "'s frame spread along the " + frame + "'s axis by its length ratio and across by its breadth ratio"
          : name === "axisFloor" || name === "axisCrown"
            ? "the trunk path's end on the figure's vertical through the reference origin (x = 0, z = 0): an authoring axis, not anatomy; it should be the line through the sections' centres at the pelvis and the head, unresolved"
            : frame === "ear"
              ? "a point of the ear's template in the ear's frame, rigid on tragion; sized by the ear's own length and breadth (Farkas), unresolved"
              : frame === "nose"
                ? "a point of the nose's frame (subnasale origin, axes from nasion and pronasale), rigid; sized by the nose's protrusion and breadth (Farkas), unresolved"
                : frame === "breast"
                  ? "on the breast frame's own x axis (y = z = 0); its length is the breast projection"
                  : "a stored point of the " + frame + "'s frame with no generating rule yet";
  return {
    name,
    frame,
    kind: "datum",
    source: "authored in step 1 and re-based into `" + frame + "` (AutoMovieHumanF1Placing.POINTS)",
    rule,
  };
}
