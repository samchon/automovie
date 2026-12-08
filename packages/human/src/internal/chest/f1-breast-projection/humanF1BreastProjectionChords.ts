import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import { readHumanBreastChords } from "../../trunk-connections/breast-projection/readHumanBreastChords";

/** Delegate F1 breast chord reading to `readHumanBreastChords`. */
export function humanF1BreastProjectionChords(
  attachment: AutoMovieHumanF1BreastProjection.IAttachment,
  count: number,
): AutoMovieVector3Tuple[] | null {
  return readHumanBreastChords(attachment, count);
}
