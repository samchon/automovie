import type { IAutoMovieHumanF1Placing } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

import type { ICentre } from "./ICentre";
import { ANCHORS } from "./ANCHORS";
import { joint } from "./joint";
import { placed } from "./placed";

export function describe(name: string): ICentre {
  const point: IAutoMovieHumanF1Placing.IPlaced = placed(name);
  const origin: boolean = point.local.every((x: number): boolean => x === 0);
  const frame: string = point.frame;
  const parent: string | null = joint(
    AutoMovieHumanF1Placing.CHAIN,
    frame,
  ).parent;
  if (origin && AutoMovieHumanF1Placement.ARTICULATED.includes(frame))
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
  const anchor: string | undefined = ANCHORS[name];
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
