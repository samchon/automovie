import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";
import type { IStatementLook } from "./IStatementLook";
import { comparedFrames } from "./comparedFrames";
import { followRound } from "./followRound";
import { movementParts } from "./movementParts";
import { prepareStatementPose } from "./prepareStatementPose";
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
  const readPose = prepareStatementPose(props, number);
  return searchFaults({
    held: one.statement.type === "relation",
    parts: movementParts(
      props,
      one,
      comparedFrames(one, wanted),
      wanted === null ? [] : [wanted.place, wanted.attitude],
      look.bounds.values(),
      interval,
    ),
    side: one.from === one.to ? "left" : "right",
    time: staging.staging.tolerance.time,
    read: (second, side): ISampled | string =>
      sampleStatement(props, look, second, side, readPose(second, side)),
  });
}
