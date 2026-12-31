import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieDirection, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingAimFrame, IAutoMovieStagingGoal } from "@automovie/interface";


/**
 * A wish at the instant `start`, or as long as is told, that one frame stands in another one as told.
 * A number holds a direction there, and every direction that is not named is open.
 */
export function wishFrame({ id, around = { type: "world" }, of, hold, speed, ...more }: wishFrame.IProps): IAutoMovieStagingGoal {
  const directions: IAutoMovieDirections = Object.fromEntries(AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.map((name): [string, IAutoMovieDirection] => {
    const wanted: number | IAutoMovieDirection = hold[name] ?? { type: "open" };
    return [name, typeof wanted === "number" ? { type: "held", value: wanted } : wanted];
  }));
  return {
    type: "goal", id, when: { type: "moment", at: { type: "instant", id: "start" } },
    aim: { type: "frame", in: around, frame: of, hold: directions, ...speed }, ...more,
  };
}
export namespace wishFrame {
  /** What is wished. */
  export interface IProps extends Pick<IAutoMovieStagingGoal, "id" | "rank" | "weight">, Partial<Pick<IAutoMovieStagingGoal, "when">> {
    /** The frame in which it is told. Absent, the world. */
    readonly around?: IAutoMovieFrameReference;

    /** The frame that shall stand there. */
    readonly of: IAutoMovieFrameReference;

    /** Metres and degrees, or another wish for a direction. */
    readonly hold: Readonly<Partial<Record<keyof IAutoMovieDirections, number | IAutoMovieDirection>>>;

    /** The speed with which it shall be there. Absent, any. */
    readonly speed?: Pick<IAutoMovieStagingAimFrame, "velocity" | "speedTolerance" | "turnTolerance">;
  }
}
