import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieHumanConicPose, IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanConicPose } from "../../../generation/AutoMovieHumanConicPose";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { REFERENCE } from "./REFERENCE";
import { frame } from "./frame";
import { direction } from "./direction";
import { path } from "./path";
import { runs } from "./runs";

export function repose(
  family: IAutoMovieHumanConicLoft.IFamily,
  at: IAutoMovieHumanF1Placement.IFrames = REFERENCE,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): IAutoMovieHumanConicPose.IReposeResult {
  const centres: AutoMovieVector3Tuple[] = path(family.name, at, locals);
  if (centres.length !== family.centres.length)
    throw new Error(
      "f1's table names " +
        centres.length +
        " centres for " +
        family.name +
        ", whose path has " +
        family.centres.length,
    );
  const segments: string[] = runs(family.name);
  function carried(run: number, d: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return AutoMovieHumanSegmentFrame.toWorldDirection(
      frame(segments[run]!, at),
      AutoMovieHumanSegmentFrame.toLocalDirection(frame(segments[run]!), d),
    );
  }
  const posed: IReposePosed = AutoMovieHumanConicPose.repose(
    family,
    centres,
    direction(family.name + ".up", at),
    carried,
    locals === undefined ? "pose" : "material",
    (run: number): boolean => segments[run] === "hand",
  );
  return {
    station: posed.station,
    family: {
      ...posed.family,
      ...(posed.family.reliefs === undefined
        ? {}
        : {
            reliefs: posed.family.reliefs.map(
              (
                relief: NonNullable<
                  IAutoMovieHumanConicLoft.IFamily["reliefs"]
                >[number],
              ): NonNullable<
                IAutoMovieHumanConicLoft.IFamily["reliefs"]
              >[number] => ({
                ...relief,
                axis: direction(relief.name + ".axis", at),
                ...(relief.turn === undefined
                  ? {}
                  : { turn: direction(relief.name + ".turn", at) }),
              }),
            ),
          }),
    },
  };
}

interface IReposePosed {
  family: IAutoMovieHumanConicLoft.IFamily;
  station: ((station: number) => number) | null;
}
