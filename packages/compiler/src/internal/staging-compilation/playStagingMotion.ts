import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  type AutoMovieKinematicsMotionDemand,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingReading,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { IPlayedLegs } from "./IPlayedLegs";
import type { IPlayedStaging } from "./IPlayedStaging";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import { resolveDemand } from "./resolveDemand";

/**
 * Play a staging from one decision to the next and write its motion, deferring
 * full staging report generation until requested.
 *
 * A demand for selected outputs excludes independent unread goals from pose
 * planning and drops unread curves when the motion is folded.
 * When `demand` supplies `horizon`, leg execution and motion output are capped
 * upfront.
 */
export function playStagingMotion(
  services: AutoMovieKinematicsStepPlaying.IPasses,
  read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<
    AutoMovieKinematicsStepPlaying.ILegRead,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  >,
  demand?: IAutoMovieStagingDemand,
): IAutoMovieStagingResult<
  IPlayedStaging,
  AutoMovieKinematicsStepPlaying.ILegRead | null
> {
  const resolved = resolveDemand(demand);
  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...services,
    tell: (finding) => findings.push(finding),
  };
  const legs: IAutoMovieStagingResult<
    IPlayedLegs,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  > = playLegs({
    passes,
    read,
    horizon: resolved.horizon,
    play: (asked) => {
      const traced = resolved.trace(asked.staging, asked.reads);
      const legPasses: AutoMovieKinematicsStepPlaying.IPasses =
        traced === null
          ? asked.passes
          : {
              ...asked.passes,
              orderSolve: planPoses(asked, traced),
              foldMotion: (foldProps) => {
                const folded = asked.passes.foldMotion({
                  ...foldProps,
                  demand: foldProps.demand ?? traced,
                });
                if (!folded.success) return folded;
                // `writeStagedMotion` requires non-null root curves on carried entries.
                // When demand pruning drops an unread body's outer root fold, retain its
                // base carried root curves while keeping all unread joint curves pruned.
                const hasDroppedRoot: boolean = folded.value.some(
                  (piece, index) =>
                    (piece.place === null && foldProps.pieces[index]?.place !== null) ||
                    (piece.attitude === null && foldProps.pieces[index]?.attitude !== null),
                );
                if (!hasDroppedRoot) return folded;
                return {
                  ...folded,
                  value: folded.value.map((piece, index) => {
                    const before = foldProps.pieces[index];
                    if (
                      before === undefined ||
                      (piece.place !== null && piece.attitude !== null)
                    )
                      return piece;
                    return {
                      ...piece,
                      place: piece.place ?? before.place,
                      attitude: piece.attitude ?? before.attitude,
                    };
                  }),
                };
              },
            };
      return playLeg({ ...asked, passes: legPasses });
    },
    write: (timed, movement, loose, end) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: timed.staging.staging.id,
        loose,
        ...(end === undefined ? {} : { end }),
      }),
    draft: (timed, movement, loose, end) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: null,
        loose,
        ...(end === undefined ? {} : { end }),
      }),
  });
  if (!legs.success) return legs;
  const { played, motion, measured, loose } = legs.value;
  const timed: AutoMovieKinematicsStepPlaying.ITimed = {
    ...legs.value.timed,
    passes,
  };
  const { staging, schedule } = timed;
  findings.push(
    ...AutoMovieKinematicsMovementWriting.measureStruts(timed, played.movement),
  );
  return {
    success: true,
    value: {
      motion,
      timed: { staging, schedule },
      findings: [
        ...legs.value.findings,
        ...findings.map((finding) => ({
          ...finding,
          segments: AutoMovieKinematicsStagingReading.locate({
            staging,
            segments: finding.segments,
          }),
        })),
      ],
      reportBasis: {
        type: "played",
        timed,
        played,
        measured,
        loose,
      },
    },
  };
}

/**
 * Keep the declaration intact for time setting, diagnostics and the report.
 * A goal that can move any body in the trace stays in the solve, even when
 * the picture requests only one of that body's channels.
 */
function planPoses(
  { staging, reads, passes }: AutoMovieKinematicsStepPlaying.ILegAsked,
  demand: AutoMovieKinematicsMotionDemand.IDemand,
): AutoMovieKinematicsStepPlaying.IPasses["orderSolve"] {
  const needed = new Set(demand.unknowns.map(({ unknown }) => unknown.body));
  const omitted = new Set<number>();
  for (const number of demand.unread) {
    const { statement } = staging.statements[number]!;
    if (statement.type !== "goal" || statement.required) continue;
    const { may } = reads.statements[number]!;
    if (may.length > 0 && may.every(({ body }) => !needed.has(body)))
      omitted.add(number);
  }
  if (omitted.size === 0) return passes.orderSolve;
  return (props) => {
    const skip = (number: number): boolean =>
      omitted.has(number) && props.staging.statements[number]!.statement === staging.statements[number]!.statement;
    return passes.orderSolve(props.active.some(skip)
      ? { ...props, active: props.active.filter((number) => !skip(number)) }
      : props);
  };
}
