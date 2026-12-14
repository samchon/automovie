import type { IAutoMovieCompiledShotSource } from "@automovie/interface";

import { prepareClipSequence } from "../keyframes/clip-playback/prepareClipSequence";
import { prepareProjectClipSequence } from "../keyframes/clip-playback/prepareProjectClipSequence";
import type { IShotObjects } from "./IShotObjects";

/**
 * Prepare a shot's object motions once, deferring a preparation error to the
 * first read so selectors that never read it still bind.
 */
export function prepareShotObjects(
  compiled: IAutoMovieCompiledShotSource,
): IShotObjects {
  try {
    const sequence: ReturnType<typeof prepareClipSequence> =
      prepareClipSequence(compiled.shot.objectMotions);
    return {
      keys: sequence.keys,
      project: (places) => prepareProjectClipSequence(sequence, places),
    };
  } catch (error) {
    return {
      keys: [],
      project: () => (): never => {
        throw error;
      },
    };
  }
}
