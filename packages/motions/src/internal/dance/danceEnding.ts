import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";

import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFaceAct as FaceAct } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import type { dancePlay } from "./dancePlay";

/**
 * The clock of a dance, and what becomes of a routine or a figure that the music stops in.
 *
 * Nothing is left out unless the author has said how such a dance ends. Without that, the
 * dance asks its clock for an instant that names the choices, which the compiler refuses
 * by that name.
 */
export function danceEnding(
  { music, count, whole, stopped }: danceEnding.IProps,
): danceEnding.IEnding {
  const { ending, release, ...open } = music;
  const { cropped, closes }: Pick<danceEnding.IEnding, "cropped" | "closes"> = {
    cropped: stopped && ending !== "finish",
    closes: stopped && ending !== "finish" && ending !== "cut",
  };
  return {
    cropped,
    closes,
    clock: Groove.clock({
      ...open,
      count: stopped && ending === "finish" ? whole : count,
      parts: 4,
      ...(release === undefined || (stopped && ending === "cut") ? {} : { release }),
    }),
    refused: stopped && ending === undefined
      ? [
          FaceAct.express<string>({
            target: { name: "ending", bases: [], channels: {} },
            intensity: 1,
            onset: "start",
            hold: "beat.1",
            offset: danceEnding.UNSTATED,
            end: danceEnding.UNSTATED,
          }),
        ]
      : [],
  };
}

/** Companions of {@link danceEnding}. */
export namespace danceEnding {
  /**
   * How a dance ends whose music stops inside a routine or a figure.
   *
   * - `finish`: the dance goes on past the music to the end of the routine or the figure.
   * - `close`: the last step that lands before the music stops is the last one. The other
   *   foot closes to it on the next beat, and the dancers stand and hold.
   * - `cut`: the dance stops with the music as it is, on the feet it stands on then, and
   *   nobody lets go or comes out of it. The next action or the end of the scene follows.
   */
  export type Ending = "finish" | "close" | "cut";

  /** The instant that stands in for an ending nobody has stated. A refusal quotes it. */
  export const UNSTATED = "ending: finish, close or cut";

  /** Metres within which a foot stands where it should: half a centimetre, which no eye tells on film. */
  export const STANDS: number = 0.005;

  /**
   * When a foot closes to one that has landed, in quarters of a beat: on the next beat or
   * as the music stops, whichever comes first, and after the music where that leaves it no
   * time.
   */
  export function closing(
    landed: number,
    swing: number,
    total: number,
  ): { readonly leave?: number; readonly time?: number } {
    const time: number = Math.min(landed + 4, total);
    return time - swing < landed ? {} : { leave: time - swing, time };
  }

  export interface IProps {
    readonly music: Omit<dancePlay.IMusic, "bars" | "meter">;

    /** The beats of the music. */
    readonly count: number;

    /** The beats of the routines or the figures that begin within it. */
    readonly whole: number;

    /** Whether the music stops before the last of them is danced. */
    readonly stopped: boolean;
  }

  export interface IEnding {
    readonly clock: Groove.ITimed;

    /** Whether what does not end within the music is left out. */
    readonly cropped: boolean;

    /** Whether the free foot closes to the last step. */
    readonly closes: boolean;

    /** What makes the compiler refuse a dance without a stated ending; empty otherwise. */
    readonly refused: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}
