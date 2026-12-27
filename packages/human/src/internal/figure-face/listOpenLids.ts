import { FACE_LID_SHARES } from "./FACE_LID_SHARES";
import type { IFaceKey } from "./IFaceKey";
import { follow } from "./follow";

/** The share of the opening that each weight leaves between the lids, as factors of a product. */
export function listOpenLids(side: "Left" | "Right"): IFaceKey["factors"] {
  return Object.entries(FACE_LID_SHARES).map(([name, share]) =>
    follow(`${name}${side}`, 1 - share, 1));
}
