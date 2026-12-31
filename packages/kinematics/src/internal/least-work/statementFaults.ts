import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { measureStatement } from "../statement-measuring/measureStatement";
import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";
import type { IStatementLook } from "./IStatementLook";
import type { KeptPart } from "./KeptPart";
import { comparedFrames } from "./comparedFrames";
import { followRound } from "./followRound";
import { movementParts } from "./movementParts";
import { prepareHeldProof } from "./prepareHeldProof";
import { prepareStatementPose } from "./prepareStatementPose";
import { prepareWanted } from "./prepareWanted";
import { rootWithin } from "./rootWithin";
import { sampleStatement } from "./sampleStatement";
import { searchFaults } from "./searchFaults";
import { statementBounds } from "./statementBounds";

/**
 * Find where a statement between two frames, or between a frame and a place that it has to
 * follow, does not hold.
 *
 * @param wanted That place, or `null` for a statement that compares two frames.
 * @param kept Gives the parts that stand from the last look. Absent, all are read.
 * @param rolled The round side of a relation, from whoever has followed it already.
 */
export function statementFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  wanted: AutoMovieKinematicsBaseChecking.IWanted | null,
  interval: IAutoMovieMotionInterval,
  kept: KeptPart = () => null,
  rolled: IStatementLook["rolled"] = followRound(props, number),
  readPose: ReturnType<typeof prepareStatementPose> = prepareStatementPose(props, number),
): IFaults {
  const { staging, schedule } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const relation = one.statement.type === "relation" ? one.statement : null;
  const time: number = relation?.tolerance?.time ?? staging.staging.tolerance.time;
  const held: boolean = relation !== null && AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.some(
    (axis) => relation.hold?.[axis]?.type !== "open",
  );
  const look: IStatementLook = {
    number,
    wanted: wanted === null ? null : prepareWanted(props, number, wanted),
    bounds: statementBounds(one, schedule.seconds),
    rolled,
  };
  const measure = measureStatement.prepare();
  return searchFaults({
    held,
    ...(wanted === null && rolled === null && one.statement.type === "goal" && one.statement.aim.type === "frame"
      ? {
          within: (inside: IAutoMovieMotionInterval, first: ISampled): boolean | null =>
            rootWithin(one, props.pieces, inside, first),
        }
      : {}),
    // The slip of a round one is a sum over the time, which no bound of the frames covers.
    ...(rolled === null && held && relation !== null
      ? { between: prepareHeldProof(props, one, relation), finest: time }
      : {}),
    // A round surface has rolled since its begin, so each second of it reads all before.
    ...(look.rolled === null ? { kept } : {}),
    parts: movementParts(
      props,
      one,
      comparedFrames(one, wanted),
      wanted === null ? [] : [wanted.place, wanted.attitude],
      look.bounds.values(),
      interval,
    ),
    side: one.from === one.to ? "left" : "right",
    time,
    read: (second, side): ISampled | string =>
      sampleStatement(props, look, second, side, readPose(second, side), measure),
  });
}
