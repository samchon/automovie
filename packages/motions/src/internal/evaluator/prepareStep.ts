import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IPreparedPostureLaid } from "../prepared-track-sampling/IPreparedPostureLaid";
import { prepareClosePreparedPosture } from "../prepared-track-sampling/prepareClosePreparedPosture";
import { prepareLayPreparedAim } from "../prepared-track-sampling/prepareLayPreparedAim";
import { prepareLayPreparedCompression } from "../prepared-track-sampling/prepareLayPreparedCompression";
import { prepareLayPreparedLevel } from "../prepared-track-sampling/prepareLayPreparedLevel";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareLayPreparedPosture } from "../prepared-track-sampling/prepareLayPreparedPosture";
import { prepareLayPreparedRoot } from "../prepared-track-sampling/prepareLayPreparedRoot";
import { prepareWritePreparedJoint } from "../prepared-track-sampling/prepareWritePreparedJoint";
import type { IRead } from "./IRead";
import type { Lay } from "./Lay";
import type { Near } from "./Near";

/**
 * What a track lays over the tracks so far; none for a track that writes
 * nothing of the body.
 */
export function prepareStep(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedTrack,
  open: IAutoMovieMotionHumanPreparedPosture | undefined,
  still: boolean,
): Lay | undefined {
  switch (track.type) {
    case "posture": {
      const { slot }: IAutoMovieMotionHumanPreparedPosture = track;
      const lay: ReturnType<typeof prepareLayPreparedPosture> =
        prepareLayPreparedPosture(body, track);
      return (read: IRead, t: number): IRead => {
        const { posture, laid } = lay(t, read.posture);
        const list: (IPreparedPostureLaid | undefined)[] = [...read.laid];
        list[slot] = laid;
        return { ...read, posture, laid: list };
      };
    }
    case "goals": {
      if (open === undefined) return undefined;
      const { slot }: IAutoMovieMotionHumanPreparedPosture = open;
      const close: ReturnType<typeof prepareClosePreparedPosture> =
        prepareClosePreparedPosture(body, open, track.fits, still);
      return (
        read: IRead,
        t: number,
        _: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
        near: Near | undefined,
      ): IRead => {
        const laid: IPreparedPostureLaid | undefined = read.laid[slot];
        if (laid === undefined) return read;
        const { posture, closed } = close(t, read.posture, laid, near?.[slot]);
        return {
          ...read,
          posture,
          closed:
            closed === undefined ? read.closed : [...read.closed, closed],
        };
      };
    }
    case "root": {
      const lay: ReturnType<typeof prepareLayPreparedRoot> =
        prepareLayPreparedRoot(track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "joint": {
      const write: ReturnType<typeof prepareWritePreparedJoint> =
        prepareWritePreparedJoint(body, track);
      return (read: IRead, t: number): IRead => {
        write(t, read.posture.joints);
        return read;
      };
    }
    case "aim": {
      const lay: ReturnType<typeof prepareLayPreparedAim> =
        prepareLayPreparedAim(body, track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "level": {
      const lay: ReturnType<typeof prepareLayPreparedLevel> =
        prepareLayPreparedLevel(body, track);
      return (read: IRead, t: number): IRead => {
        lay(t, read.posture);
        return read;
      };
    }
    case "limb": {
      const lay: ReturnType<typeof prepareLayPreparedLimb> =
        prepareLayPreparedLimb(body, track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "compression": {
      const lay: ReturnType<typeof prepareLayPreparedCompression> =
        prepareLayPreparedCompression(body, track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "prop":
      return undefined;
  }
}
