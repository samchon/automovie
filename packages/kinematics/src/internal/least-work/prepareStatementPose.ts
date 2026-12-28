import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { coordinatesOnWay } from "./coordinatesOnWay";
import { movementIndex } from "./movementIndex";
import { poseBody } from "./poseBody";
import { statementMoments } from "./statementMoments";

/**
 * Read a statement across one movement, keeping the poses of its named moments.
 *
 * Read the current pose first so that its missing place still takes precedence.
 * A kept moment has its own side, independent of the side of the sample.
 * Nothing is read of the statement before a second is asked. A coordinate that the statement
 * does not read is not read here either, so its value in the pose does not count.
 */
export function prepareStatementPose(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces">,
  number: number,
): (
  second: number,
  side: AutoMovieCompilerSide,
) => Pick<AutoMovieKinematicsStatementMeasuring.IProps, "pose" | "kept"> | string {
  const { staging, schedule, reads, pieces } = props;
  const listAsked = (): IAsked => {
    const { byBody, holders } = movementIndex(props);
    const { ends, unknowns, loose, masses, carried }: IAutoMovieResolvedReads.IStatement = reads.statements[number]!;
    return {
      bodies: [
        ...new Set([...ends.map(({ body }): number => body), ...unknowns.map((
          { body },
        ): number => body), ...loose, ...masses, ...carried]),
      ].filter((body: number): boolean => body >= 0),
      coordinates: coordinatesOnWay(staging, pieces, unknowns, new Set([...loose, ...masses, ...carried]), holders),
      byBody,
    };
  };
  let asked: IAsked | undefined;
  const cached: Map<number, { left?: IAutoMovieResolvedPose | string; right?: IAutoMovieResolvedPose | string }> = new Map();
  const poseAt = (
    at: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieResolvedPose | string => {
    let entry = cached.get(at);
    if (entry !== undefined && entry[side] !== undefined) return entry[side]!;
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    const sweeps: Map<number, Map<number, never>> = new Map();
    asked ??= listAsked();
    for (const body of asked.bodies) {
      const read = poseBody(
        staging,
        pieces,
        body,
        at,
        side,
        seen,
        asked.coordinates,
        asked.byBody,
        sweeps,
      );
      if (typeof read === "string") {
        if (entry === undefined) {
          entry = {};
          cached.set(at, entry);
        }
        entry[side] = read;
        return read;
      }
    }
    const result: IAutoMovieResolvedPose = {
      bodies: [...seen.values()].sort((a, b): number => a.body - b.body),
    };
    if (entry === undefined) {
      entry = {};
      cached.set(at, entry);
    }
    entry[side] = result;
    return result;
  };
  const readKept = (): readonly AutoMovieKinematicsStatementMeasuring.IKept[] | string => {
    const one = staging.statements[number]!;
    const list: AutoMovieKinematicsStatementMeasuring.IKept[] = [];
    for (const moment of statementMoments(one, reads.statements[number]!)) {
      const before = poseAt(
        schedule.seconds[moment]!,
        moment === one.to ? "left" : "right",
      );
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

/** What a statement reads of a pose. */
interface IAsked {
  readonly bodies: readonly number[];
  readonly coordinates: ReturnType<typeof coordinatesOnWay>;
  readonly byBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>;
}
