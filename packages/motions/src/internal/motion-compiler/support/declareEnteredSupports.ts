import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * Restate the supports the action is entered on as contacts of the support that
 * takes them over.
 *
 * A contact without a target stays where it was entered, so each needs only the
 * part that bears. A strike bears nothing.
 *
 * @param context The displayed entry.
 * @param end The instant the first stated support opens.
 */
export function declareEnteredSupports<Instant extends string>(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  end: Instant,
): IAutoMovieMotionHumanBase.ISupportContact<Instant>[] {
  return context.entry.supports.flatMap((support) => {
    if (support.kind === "strike") return [];
    const effector:
      | IAutoMovieMotionHumanBase.ISupportEffector
      | undefined = effectorOf(support);
    return effector === undefined
      ? []
      : [
          {
            effector,
            end,
            ...(support.kind === "grip" ? { kind: "grip" as const } : {}),
            ...(support.load === undefined ||
            support.load <= 0 ||
            support.load >= 1
              ? {}
              : { load: { share: support.load } }),
          },
        ];
  });
}

/** The body part an entered support bears on. */
function effectorOf({
  part,
  region,
  socket,
}: IAutoMovieMotionHumanEntryState.ISupport):
  | IAutoMovieMotionHumanBase.ISupportEffector
  | undefined {
  const side: AutoMovieHumanSide = part.startsWith("right") ? "right" : "left";
  if (part === "leftFoot" || part === "rightFoot")
    return {
      type: "foot",
      side,
      ...(socket === "heel" || socket === "ball" || socket === "toe"
        ? { point: socket }
        : {}),
    };
  if (region !== undefined) return { type: "region", region };
  switch (part) {
    case "leftHand":
    case "rightHand":
      return { type: "hand", side };
    case "leftLowerArm":
    case "rightLowerArm":
      return { type: "forearm", side };
    case "leftLowerLeg":
    case "rightLowerLeg":
      return { type: "shin", side };
    case "seat":
      return { type: "pelvis" };
    case "back":
      return { type: "back" };
    case "chest":
      return { type: "chest" };
    case "head":
      return { type: "head" };
    case "leftUpperArm":
    case "leftUpperLeg":
    case "rightUpperArm":
    case "rightUpperLeg":
    default:
      return undefined;
  }
}
