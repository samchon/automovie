import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/**
 * A registered excursion needs a measured or estimated rigid endpoint.
 * A donor face target alone would move the skin without its lower teeth.
 * Pass through unrelated expressions and the legacy chord calibration.
 */
export function supportsHumanJawChannel(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  name: string,
): boolean {
  if (jaw.type === "chord") return true;
  if (name === "jawLeft") return jaw.left > 0;
  if (name === "jawRight") return jaw.right > 0;
  if (name === "jawForward") return jaw.protrusion > 0;
  return true;
}
