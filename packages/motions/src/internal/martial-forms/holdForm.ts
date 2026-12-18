import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IFormPlace } from "./IFormPlace";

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
