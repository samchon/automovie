import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * The base a body is on as it leaves an action at a share of it.
 * Parameter props: The action's declared base.
 * Returns: The reader of the base the next action is entered on, at the base
 * the action was entered on, the supports open at the instant and the share of
 * the action reached.
 */
export function prepareHumanBaseAfter(
  props: Pick<IAutoMovieMotionHumanBase.IAfterProps, "declared">,
): (
  at: Omit<IAutoMovieMotionHumanBase.IAfterProps, "declared">,
) => IAutoMovieMotionHumanBase {
  const declared: IAutoMovieMotionHumanBase | undefined = props.declared;
  return (
    at: Omit<IAutoMovieMotionHumanBase.IAfterProps, "declared">,
  ): IAutoMovieMotionHumanBase => {
    if (declared !== undefined && at.ratio >= 1 - 1e-9) return declared;
    const shown: IAutoMovieMotionHumanBase.Kind = shownKind(at.supports);
    if (declared?.kind === shown) return declared;

    // A base no contact shows (kneeling, crouched, leaning, hanging) is kept
    // by an action that declares none while the feet still bear.
    if (
      at.entered.kind === shown ||
      (declared === undefined &&
        shown === "standing" &&
        at.entered.kind !== "seated" &&
        at.entered.kind !== "lying")
    )
      return at.entered;
    return { kind: shown };
  };
}

/**
 * The base the open supports show: a seat before a lie before a knee, each
 * read off the supports in one pass.
 */
function shownKind(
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
