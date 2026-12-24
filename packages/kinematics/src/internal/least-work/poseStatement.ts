import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { poseBody } from "./poseBody";
import { statementMoments } from "./statementMoments";

/** Read every body that a statement reads, at one second and at the moments from which it keeps something, or say what is missing. */
export function poseStatement(
  { staging, schedule, reads, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces">,
  number: number,
  second: number,
  side: AutoMovieCompilerSide,
): Pick<AutoMovieKinematicsStatementMeasuring.IProps, "pose" | "kept"> | string {
  const { ends, unknowns, loose, masses, carried }: IAutoMovieResolvedReads.IStatement = reads.statements[number]!;
  const bodies: readonly number[] = [
    ...new Set([...ends.map(({ body }): number => body), ...unknowns.map((
      { body },
    ): number => body), ...loose, ...masses, ...carried]),
  ].filter((body: number): boolean => body >= 0);
  const poseAt = (
    at: number,
    from: AutoMovieCompilerSide,
  ): IAutoMovieResolvedPose | string => {
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    for (const body of bodies) {
      const read = poseBody(staging, pieces, body, at, from, seen);
      if (typeof read === "string") return read;
    }
    return {
      bodies: [...seen.values()].sort((a, b): number => a.body - b.body),
    };
  };
  const pose: IAutoMovieResolvedPose | string = poseAt(second, side);
  if (typeof pose === "string") return pose;

  const kept: AutoMovieKinematicsStatementMeasuring.IKept[] = [];
  for (
    const moment of
    statementMoments(staging.statements[number]!, reads.statements[number]!)
  ) {
    const before: IAutoMovieResolvedPose | string = poseAt(
      schedule.seconds[moment]!,
      moment === staging.statements[number]!.to ? "left" : "right",
    );
    if (typeof before === "string") return before;
    kept.push({ moment, pose: before });
  }
  return { pose, kept };
}
