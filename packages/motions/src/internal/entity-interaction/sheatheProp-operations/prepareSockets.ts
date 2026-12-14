import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ENTRY } from "./ENTRY";
import { SEAT } from "./SEAT";
import { SLIDE } from "./SLIDE";
import { SLIDER } from "./SLIDER";

/**
 * The seat on the mouth, turned half about its `X` so a blade's `+Y` runs into
 * the carrier; the entry the withdrawal out along the mouth's `+Y`; the slider
 * from the seat toward the entry, its `+X` along that line; and the slide
 * socket at the slider's travel.
 */
export function prepareSockets(
  withdrawal: number,
): (mouth: IAutoMovieAffordance) => (travel: number) => IAutoMovieAffordance[] {
  // The two turns are fixed whole: half a turn about `X`, a quarter about `Z`.
  const flip: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  })(180);
  const quarter: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
  return (
    mouth: IAutoMovieAffordance,
  ): ((travel: number) => IAutoMovieAffordance[]) => {
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(mouth.frame.rotation, flip),
    );
    const out: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      mouth.frame.rotation,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    function at(distance: number): IAutoMovieVector3 {
      return AutoMovieCoreVector3.add(
        mouth.frame.translation,
        AutoMovieCoreVector3.scale(out, distance),
      );
    }
    // The seat, the entry and the slider stay where the mouth puts them.
    const fixed: IAutoMovieAffordance[] = [
      {
        id: SEAT,
        kind: "socket",
        frame: {
          translation: mouth.frame.translation,
          rotation,
          scale: mouth.frame.scale,
        },
        extent: null,
      },
      {
        id: ENTRY,
        kind: "socket",
        frame: {
          translation: at(withdrawal),
          rotation,
          scale: mouth.frame.scale,
        },
        extent: null,
      },
      {
        id: SLIDER,
        kind: "slider",
        frame: {
          translation: mouth.frame.translation,
          rotation: AutoMovieCoreQuaternion.normalize(
            AutoMovieCoreQuaternion.multiply(mouth.frame.rotation, quarter),
          ),
          scale: mouth.frame.scale,
        },
        extent: null,
        travel: withdrawal,
      },
    ];
    return (travel: number): IAutoMovieAffordance[] => [
      ...fixed,
      {
        id: SLIDE,
        kind: "socket",
        frame: {
          translation: at(travel),
          rotation,
          scale: mouth.frame.scale,
        },
        extent: null,
      },
    ];
  };
}
