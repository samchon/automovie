import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanTouchContacts,
} from "@automovie/interface";

/*
 * A touch's windows from `ready` to `relax`: the hand's `grip` on what it
 * bears on, and a `lie` of each of the arm's resting segments on the person's
 * segment.
 * Parameter clock: The touch's clock.
 * Parameter side: The arm.
 * Parameter hand: What the hand bears on; no grip window when absent.
 * Parameter rests: The arm's rests.
 * Returns: The windows.
 */
export function humanTouchContactsWindows(
  clock: IAutoMovieMotionClock,
  side: AutoMovieHumanSide,
  hand: IAutoMovieMotionHumanContactWindow.ISupport | undefined,
  rests: readonly IAutoMovieMotionHumanTouchContacts.IRest[],
): IAutoMovieMotionHumanContactWindow[] {
  const start: number = clock.at("ready") / clock.duration;
  const end: number = clock.at("relax") / clock.duration;
  return [
    ...(hand === undefined
      ? []
      : [
          {
            part: `${side}Hand` as const,
            kind: "grip" as const,
            from: start,
            to: end,
            support: hand,
          },
        ]),
    ...rests.map(
      (
        rest: IAutoMovieMotionHumanTouchContacts.IRest,
      ): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}${rest.part === "upperArm" ? "UpperArm" : "LowerArm"}`,
        kind: "lie",
        from: start,
        to: end,
        support: { kind: "person", subject: rest.subject, bone: rest.on },
      }),
    ),
  ];
}
