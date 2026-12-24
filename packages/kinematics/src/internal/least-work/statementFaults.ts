import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IRowBound } from "./IRowBound";
import type { ISampled } from "./ISampled";
import type { IStatementLook } from "./IStatementLook";
import { carriedRelations } from "./carriedRelations";
import { comparedFrames } from "./comparedFrames";
import { encloseRows } from "./encloseRows";
import { followRound } from "./followRound";
import { movementCuts } from "./movementCuts";
import { rowBounds } from "./rowBounds";
import { sampleStatement } from "./sampleStatement";
import { searchFaults } from "./searchFaults";
import { statementBounds } from "./statementBounds";

/**
 * Find where a statement between two frames, or between a frame and a place that it has to
 * follow, does not hold.
 *
 * @param wanted That place, or `null` for a statement that compares two frames.
 */
export function statementFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  wanted: AutoMovieKinematicsBaseChecking.IWanted | null,
  interval: IAutoMovieMotionInterval,
): IFaults {
  const { staging, schedule } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const look: IStatementLook = {
    number,
    wanted,
    bounds: statementBounds(one, schedule.seconds),
    rolled: followRound(props, number),
  };
  const frames = comparedFrames(one, wanted);
  return searchFaults({
    seconds: movementCuts(
      props,
      one,
      frames,
      wanted === null ? [] : [wanted.place, wanted.attitude],
      interval,
    ),
    shortest: staging.staging.tolerance.time,
    side: one.from === one.to ? "left" : "right",
    read: (second, side): ISampled | string =>
      sampleStatement(props, look, second, side),
    enclose: (first, last) => {
      const relations = carriedRelations(
        props,
        frames,
        (first.second + last.second) / 2,
      );
      const bounds: readonly IRowBound[] | string = rowBounds(
        props,
        look,
        relations,
        [first, last],
      );
      return typeof bounds === "string"
        ? bounds
        : encloseRows(first, last, bounds);
    },
  });
}
