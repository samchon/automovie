import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LEFT } from "../reference-frames/LEFT";
import type { IInstrumentStringBar } from "./IInstrumentStringBar";

/** Read the ends of a rigid bar along its authored +X axis. */
export function prepareInstrumentStringBar({
  frame,
  length,
}: IAutoMovieAffordance): IInstrumentStringBar {
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    LEFT,
  );
  return {
    axis,
    start: AutoMovieEngineVector3.addScaled(
      frame.translation,
      axis,
      -length! / 2,
    ),
    end: AutoMovieEngineVector3.addScaled(frame.translation, axis, length! / 2),
  };
}
