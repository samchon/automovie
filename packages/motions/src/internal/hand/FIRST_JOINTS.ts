import type { ISurfaceJoint } from "./ISurfaceJoint";
import { THUMB } from "./THUMB";
import { INDEX } from "./INDEX";
import { MIDDLE } from "./MIDDLE";
import { RING } from "./RING";
import { LITTLE } from "./LITTLE";

export const FIRST_JOINTS: readonly ISurfaceJoint[] = [
  { digit: "thumbTip", ...THUMB },
  { digit: "thumbPad", ...THUMB },
  { digit: "indexTip", ...INDEX },
  { digit: "indexPad", ...INDEX },
  { digit: "middleTip", ...MIDDLE },
  { digit: "middlePad", ...MIDDLE },
  { digit: "ringTip", ...RING },
  { digit: "ringPad", ...RING },
  { digit: "littleTip", ...LITTLE },
  { digit: "littlePad", ...LITTLE },
];
