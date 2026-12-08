import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * The base the open supports show: a seat before a lie before a knee, each
 * read off the supports in one pass.
 */
export function shownKind(
  supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
): IAutoMovieMotionHumanBase.Kind {
  let lying: boolean = false;
  let kneeling: boolean = false;
  for (const support of supports) {
    if (support.kind === "seat") return "seated";
    lying ||= support.kind === "lie";
    kneeling ||=
      support.kind === "bear" &&
      (support.part === "leftLowerLeg" || support.part === "rightLowerLeg");
  }
  return lying ? "lying" : kneeling ? "kneeling" : "standing";
}
