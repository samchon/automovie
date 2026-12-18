import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPartReachArm,
} from "@automovie/interface";

/**
 * Lay the index finger on the face: hold it there, push glasses 12 mm up the
 * nose, or rub the hand's own temple 15 mm either way (travels provisional).
 */
export function declareGestureTouch(
  props: IAutoMovieMotionHumanGesture.IParams,
  side: AutoMovieHumanSide,
  count: number,
): IAutoMovieMotionHumanPartReachArm<IAutoMovieMotionHumanGesture.Instant> {
  const region: AutoMovieHumanoidRegion =
    props.kind === "pushGlasses"
      ? "noseBridge"
      : props.kind === "scratchHead"
        ? side === "left"
          ? "templeLeft"
          : "templeRight"
        : (props.region ?? "forehead");
  const rubbed: boolean = props.kind === "scratchHead";
  const first: IAutoMovieMotionHumanEffectorGoal = touch(rubbed ? 0.015 : 0);
  return {
    type: "reachArm",
    props: {
      side,
      start: "prepare",
      shape: "flat",
      stages: [
        { type: "goal", goal: first, start: "strokeStart" },
        ...(rubbed
          ? [
              {
                type: "stroke" as const,
                stroke: {
                  type: "between" as const,
                  from: first,
                  to: touch(-0.015),
                },
                count,
                start: "strokeStart" as const,
                end: "strokeEnd" as const,
              },
            ]
          : []),
        {
          type: "goal",
          goal: props.kind === "pushGlasses" ? touch(0.012) : first,
          start: "strokeEnd",
          end: "retract",
        },
      ],
      back: "end",
    },
  };

  function touch(up: number): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side, surface: "indexPad" },
      align: "contact",
      target:
        up === 0
          ? { type: "site", site: region }
          : {
              type: "surfacePatch",
              of: { type: "site", site: region },
              placement: { type: "offset", up, out: 0 },
            },
    };
  }
}
