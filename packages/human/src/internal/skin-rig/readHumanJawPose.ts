import type {
  IAutoMovieHumanJawArticulation,
  IAutoMovieHumanJawPose,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/**
 * Turn a jaw pose into a prepared jaw's articulation.
 *
 * Every opening command measures lower edge travel from neutral. Absolute
 * ruler distance has a different origin and may decrease before it rises.
 *
 * @param jaw The prepared jaw.
 * @param pose The jaw pose, millimetres.
 * @returns The jaw's flexion and channel weights.
 */
export function readHumanJawPose(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  pose: IAutoMovieHumanJawPose,
): IAutoMovieHumanJawArticulation {
  const opening: number = pose.opening ?? 0;
  const lateral: number = pose.lateralExcursion ?? 0;
  const forward: number = pose.protrusion ?? 0;
  if (
    !Number.isFinite(opening) ||
    !Number.isFinite(lateral) ||
    !Number.isFinite(forward)
  )
    throw new RangeError("Jaw pose distances must be finite.");
  if (jaw.type === "central-edge-ruler-v2") {
    if (opening < 0 || opening > jaw.travel)
      throw new RangeError("Opening exceeds the registered range.");
    if (
      forward < 0 ||
      forward > jaw.protrusion ||
      lateral > jaw.left ||
      -lateral > jaw.right
    )
      throw new RangeError("Jaw excursion exceeds the registered guidance.");
    if ((opening && (lateral || forward)) || (lateral && forward))
      throw new RangeError("No registered combined jaw trajectory.");
    return {
      flexion: opening === 0
        ? 0
        : opening === jaw.travel
          ? jaw.flexionLimit
          : 2 * Math.asin(opening / (2 * jaw.reach)) * (180 / Math.PI),
      jawForward: forward === 0 ? 0 : forward / jaw.protrusion,
      jawLeft: lateral <= 0 ? 0 : lateral / jaw.left,
      jawRight: lateral >= 0 ? 0 : -lateral / jaw.right,
    };
  }
  const unit = (x: number): number => Math.min(1, Math.max(0, x));
  return {
    flexion: opening <= 0
      ? 0
      : 2 * Math.asin(Math.min(1, opening / (2 * jaw.reach))) * (180 / Math.PI),
    jawForward: jaw.protrusion ? unit(forward / jaw.protrusion) : 0,
    jawLeft: jaw.lateral ? unit(lateral / jaw.lateral) : 0,
    jawRight: jaw.lateral ? unit(-lateral / jaw.lateral) : 0,
  };
}
