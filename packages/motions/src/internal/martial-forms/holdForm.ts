import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One place of a form's hand, measured from the shoulder that carries it. */
export interface IFormPlace {
  /** Outward from the shoulder to the hand's own side, or on the midline. */
  out: NonNullable<IAutoMovieMotionFrameTargetProportional.IDistance["shares"]> | "midline";

  /** Above the shoulder. */
  up: NonNullable<IAutoMovieMotionFrameTargetProportional.IDistance["shares"]>;

  /** Ahead of the shoulder. */
  ahead: NonNullable<IAutoMovieMotionFrameTargetProportional.IDistance["shares"]>;

  /** Where the palm faces: `in` is toward the midline. */
  palm: "up" | "down" | "ahead" | "in";

  /** Whether the arm reaches out to its whole length, as a punch does. */
  extended?: true;
}

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Bring a hand to a place of the form at an instant and hold it to another. */
export function holdForm(
  side: AutoMovieHumanSide,
  place: IFormPlace,
  start: string,
  end?: string,
): IAutoMovieMotionHumanReach.IStage<string> {
  const shoulder = { type: "link", link: `${side}UpperArm` } as const;
  const outward: number = side === "left" ? 1 : -1;
  const palm: IAutoMovieVector3 = {
    up: UP,
    down: { x: 0, y: -1, z: 0 },
    ahead: AHEAD,
    in: { x: -outward, y: 0, z: 0 },
  }[place.palm];
  return {
    type: "goal",
    start,
    ...(end === undefined ? {} : { end }),
    goal: {
      effector: { type: "hand", side },
      target: {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        ...(place.out === "midline"
          ? {}
          : {
              x: {
                from: shoulder,
                shares: Object.fromEntries(
                  Object.entries(place.out).map(([measure, share]) => [
                    measure,
                    outward * share,
                  ]),
                ),
              },
            }),
        y: { from: shoulder, shares: place.up },
        z: { from: shoulder, shares: place.ahead },
        facing: { z: place.palm === "ahead" ? UP : AHEAD, y: palm },
      },
      align: "frame",
      track: "frozen",
      ...(place.extended === undefined
        ? {}
        : { margin: { type: "share", share: 1 } }),
    },
  };
}
