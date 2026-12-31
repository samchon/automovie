import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SLEEVE_FRAMES } from "./SLEEVE_FRAMES";

/**
 * The two sleeves of a bar whose body is named `bar` and whose sleeves turn about the model's
 * `X` axis, with the names that every bar gives their places and their bearings.
 *
 * @param between From one sleeve's bearing to the other's, metres.
 * @param left The sleeve toward `+X`, with its plates.
 * @param right The sleeve toward `-X`, with its plates.
 */
export function sleevedBar(
  between: IStandingBodies.Measure,
  left: IAutoMoviePart | IAutoMoviePartUse,
  right: IAutoMoviePart | IAutoMoviePartUse,
): Pick<IStandingBodies, "mounts" | "exports"> {
  const half: IStandingBodies.Measure = MEASURE.times(0.5, between);
  const places = {
    leftSleeveMount: AutoMovieArchetypePart.ref("leftSleeve", "mount"),
    rightSleeveMount: AutoMovieArchetypePart.ref("rightSleeve", "mount"),
    leftEnd: AutoMovieArchetypePart.ref("leftSleeve", "end"),
    rightEnd: AutoMovieArchetypePart.ref("rightSleeve", "end"),
  };
  return {
    mounts: {
      leftSleeve: { body: "bar", part: left, at: [half, 0, 0], turn: SLEEVE_FRAMES.left },
      rightSleeve: {
        body: "bar",
        part: right,
        at: [MEASURE.times(-1, half), 0, 0],
        turn: SLEEVE_FRAMES.right,
      },
    },
    exports: {
      ports: places,
      sites: places,
      controls: {
        spinLeft: AutoMovieArchetypePart.ref("leftSleeve", "spin"),
        spinRight: AutoMovieArchetypePart.ref("rightSleeve", "spin"),
      },
    },
  };
}
