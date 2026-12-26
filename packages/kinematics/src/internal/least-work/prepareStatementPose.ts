import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { poseBody } from "./poseBody";
import { statementMoments } from "./statementMoments";

/**
 * Read a statement across one movement, keeping the poses of its named moments.
 *
 * Read the current pose first so that its missing place still takes precedence.
 * A kept moment has its own side, independent of the side of the sample.
 * Nothing is read of the statement before a second is asked.
 */
export function prepareStatementPose(
  { staging, schedule, reads, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces">,
  number: number,
): (second: number, side: AutoMovieCompilerSide) => Pick<AutoMovieKinematicsStatementMeasuring.IProps, "pose" | "kept"> | string {
  const listBodies = (): readonly number[] => {
    const { ends, unknowns, loose, masses, carried }: IAutoMovieResolvedReads.IStatement = reads.statements[number]!;
    return [
      ...new Set([...ends.map(({ body }): number => body), ...unknowns.map(({ body }): number => body), ...loose, ...masses, ...carried]),
    ].filter((body: number): boolean => body >= 0);
  };
  let bodies: readonly number[] | undefined;
  const poseAt = (at: number, side: AutoMovieCompilerSide): IAutoMovieResolvedPose | string => {
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    bodies ??= listBodies();
    for (const body of bodies) {
      const read = poseBody(staging, pieces, body, at, side, seen);
      if (typeof read === "string") return read;
    }
    return { bodies: [...seen.values()].sort((a, b): number => a.body - b.body) };
  };
  const readKept = (): readonly AutoMovieKinematicsStatementMeasuring.IKept[] | string => {
    const one = staging.statements[number]!;
    const list: AutoMovieKinematicsStatementMeasuring.IKept[] = [];
    for (const moment of statementMoments(one, reads.statements[number]!)) {
      const before = poseAt(schedule.seconds[moment]!, moment === one.to ? "left" : "right");
      if (typeof before === "string") return before;
      list.push({ moment, pose: before });
    }
    return list;
  };
  let kept: ReturnType<typeof readKept> | undefined;
  return (second, side) => {
    const pose = poseAt(second, side);
    if (typeof pose === "string") return pose;
    kept ??= readKept();
    return typeof kept === "string" ? kept : { pose, kept };
  };
}
