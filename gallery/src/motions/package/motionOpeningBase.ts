import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

/**
 * The base an action needs when it is the first of a film, read from what the
 * action declares and not from its name.
 *
 * A body in water, one seated with both feet on what carries the seat, and one
 * in the air can open a film. An action that states no base is taken standing.
 *
 * @todo Waits for `motions` to publish the entry of every motion with its
 *   description: the kind of support and the pose it starts from. Then that
 *   entry replaces this reading, and it answers for every kind of body.
 * @param play The bound action.
 * @returns The base it opens on.
 */
export function motionOpeningBase(play: IAutoMovieMotionHumanPlay): IAutoMovieMotionHumanBase.Kind {
  const declared: IAutoMovieMotionHumanPart = play.law.base;
  const part: IAutoMovieMotionHumanPart | IAutoMovieMotionHumanOperand | undefined =
    declared.type === "input" ? play.binding?.operands?.[declared.name] : declared;
  switch (part?.type) {
    case "swim":
    case "immersed":
      return "immersed";
    case "entered": {
      const base: IAutoMovieMotionHumanBase.IEntryRequirement["base"] = part.props.require?.base;
      if (base === undefined) return "standing";
      const admitted: readonly IAutoMovieMotionHumanBase.Kind[] = typeof base === "string" ? [base] : base;
      return admitted.includes("standing") ? "standing" : admitted[0] ?? "standing";
    }
    case "ride": {
      const { feet, posture, site, transfer } = part.props;
      const carrier: string | undefined = site.type === "site" ? site.entity : undefined;
      return transfer === undefined && carrier !== undefined &&
        (posture === "seat" || posture === "astride") &&
        feet?.left.entity === carrier && feet.right.entity === carrier
        ? "seated"
        : "standing";
    }
    default:
      return "standing";
  }
}
