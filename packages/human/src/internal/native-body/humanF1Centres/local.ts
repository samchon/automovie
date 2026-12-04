import type { AutoMovieVector3Tuple, IAutoMovieHumanF1SegmentLengths, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1SegmentLengths } from "../../../generation/AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { ANCHORS } from "./ANCHORS";
import { joint } from "./joint";
import { placed } from "./placed";

export function local(name: string, fields: IAutoMovieHumanF1SegmentLengths.IFields = AutoMovieHumanF1SegmentLengths.F1, chain: readonly IAutoMovieHumanSegmentJoint[] = AutoMovieHumanF1Placing.CHAIN): AutoMovieVector3Tuple {
  const base: AutoMovieVector3Tuple = AutoMovieHumanF1SegmentLengths.local(
    fields,
    name,
  );
  const anchor: string | undefined = ANCHORS[name];
  if (anchor === undefined) return placed(name).frame === "thorax" ? AutoMovieHumanF1TrunkLength.local(name, base, chain) : base;
  const [own, stored]: IAutoMovieHumanSegmentJoint[] = [
    joint(chain, anchor),
    joint(AutoMovieHumanF1Placing.CHAIN, anchor),
  ];
  if (own!.parent !== placed(name).frame) throw new Error("the anchor " + anchor + " does not stand in the frame of " + name);
  if (own!.offset.every((x: number, k: number): boolean => Object.is(x, stored!.offset[k]))) return base;
  return AutoMovieHumanSegmentFrame.add(
    base,
    AutoMovieHumanSegmentFrame.sub(own!.offset, stored!.offset),
  );
}
