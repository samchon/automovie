import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { standCurve } from "../curve-writing/standCurve";

/**
 * A frame where its declared way leads it, with the curves of that way.
 *
 * Like a frame of another movement it is read from curves of its own. No body has an empty id and
 * an author's frame names no statement in this way, so it is found by nobody else.
 *
 * @param frame The frame that follows the way.
 * @param led The way in the world. An attitude that it leaves open stands unturned.
 * @param interval Seconds of the way.
 */
export function wayFrame(
  frame: IAutoMovieResolvedFrame,
  led: Pick<AutoMovieKinematicsBaseChecking.IWanted, "statement" | "attitude"> & {
    readonly place: NonNullable<AutoMovieKinematicsBaseChecking.IWanted["place"]>;
  },
  interval: IAutoMovieMotionInterval,
): AutoMovieKinematicsFrameReading.ITrack {
  return {
    frame: {
      type: "derived",
      rule: { type: "base", frame: { type: "body", body: "" }, without: [] },
      of: [frame],
      bodies: new Int32Array(0),
      statements: Int32Array.of(led.statement),
      moment: -1,
    },
    interval,
    place: led.place,
    attitude: led.attitude ?? standCurve("attitude", [0, 0, 0, 1], interval),
  };
}
