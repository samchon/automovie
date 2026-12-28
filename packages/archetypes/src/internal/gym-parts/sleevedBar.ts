import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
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
  const half: IStandingBodies.Measure = M.times(0.5, between);
  const places = {
    leftSleeveMount: A.ref("leftSleeve", "mount"),
    rightSleeveMount: A.ref("rightSleeve", "mount"),
    leftEnd: A.ref("leftSleeve", "end"),
    rightEnd: A.ref("rightSleeve", "end"),
  };
  return {
    mounts: {
      leftSleeve: { body: "bar", part: left, at: [half, 0, 0], turn: SLEEVE_FRAMES.left },
      rightSleeve: {
        body: "bar",
        part: right,
        at: [M.times(-1, half), 0, 0],
        turn: SLEEVE_FRAMES.right,
      },
    },
    exports: {
      ports: places,
      sites: places,
      controls: {
        spinLeft: A.ref("leftSleeve", "spin"),
        spinRight: A.ref("rightSleeve", "spin"),
      },
    },
  };
}
