import type {
  IAutoMovieCompilerReference,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLooseStopping,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsStagingReading,
  type AutoMovieKinematicsStepPlaying,
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";

import type { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import type { IPlayedStaging } from "./IPlayedStaging";
import { continueStaging } from "./continueStaging";
import { playStagingMotion } from "./playStagingMotion";
import { pruneStagingForDemand } from "./pruneStagingForDemand";
import { resolveDemand } from "./resolveDemand";
import { stagingNeedsDrawn } from "./stagingNeedsDrawn";
import { tellWorn } from "./tellWorn";

/**
 * Compile one staging into its playable motion and deferred report basis,
 * without eagerly running `reportStaging` or `writeLaid`.
 *
 * Skips scene-based `rigReading.drawn` materialization when the staging does not
 * inspect drawn-surface clearance offsets.
 */
export function compileStagingMotion(props: {
  readonly passes: AutoMovieKinematicsStepPlaying.IPasses;
  readonly staging: IAutoMovieStaging;
  readonly continues: IAutoMovieStagedState | null;
  readonly demand?: IAutoMovieStagingDemand;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    options?: AutoMovieCompilerRigReading.IOptions,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;
  readonly isWornBy?: Parameters<typeof tellWorn>[2];
}): IAutoMovieStagingResult<IPlayedStaging, IPlayedStaging | null> {
  const { passes, demand, isWornBy = (): boolean => false } = props;
  const resolvedDemand = resolveDemand(demand);
  const relaxedStaging: IAutoMovieStaging = resolvedDemand.applyToStaging(
    props.staging,
  );
  const pruned = pruneStagingForDemand(relaxedStaging, demand, isWornBy);
  const stagingInput: IAutoMovieStaging = pruned.staging;
  const remapFinding = (
    finding: AutoMovieKinematicsStepPlaying.IFinding,
  ): AutoMovieKinematicsStepPlaying.IFinding => {
    const { bodyIndices, statementIndices } = pruned;
    if (bodyIndices === null || statementIndices === null) return finding;
    const remapSegments = (
      segments: readonly (string | number)[],
    ): readonly (string | number)[] => {
      const [head, index, ...rest] = segments;
      if (head === "bodies" && typeof index === "number") {
        const original: number | undefined = bodyIndices[index];
        if (original !== undefined && original !== index)
          return [head, original, ...rest];
      } else if (head === "statements" && typeof index === "number") {
        const original: number | undefined = statementIndices[index];
        if (original !== undefined && original !== index)
          return [head, original, ...rest];
      }
      return segments;
    };
    const remapNode = <K extends string>(
      node: IAutoMovieCompilerRegistry.IRelative<K>,
    ): IAutoMovieCompilerRegistry.IRelative<K> => {
      if (node.via && node.via.length > 0) {
        const [first, ...rest] = node.via;
        const mappedFirst = remapSegments(first!.segments);
        return mappedFirst === first!.segments
          ? node
          : { ...node, via: [{ ...first!, segments: mappedFirst }, ...rest] };
      }
      const mappedSegments = remapSegments(node.segments);
      const mappedCauses = node.causes?.map((cause) => remapNode(cause));
      const causesChanged: boolean =
        mappedCauses !== undefined &&
        mappedCauses.some((one, i) => one !== node.causes![i]);
      if (mappedSegments === node.segments && !causesChanged) return node;
      return {
        ...node,
        segments: mappedSegments,
        ...(mappedCauses !== undefined ? { causes: mappedCauses } : {}),
      };
    };
    return remapNode(finding);
  };
  const drawn: boolean = stagingNeedsDrawn(stagingInput);
  const declared: ReturnType<typeof AutoMovieKinematicsStagingOpening.read> =
    AutoMovieKinematicsStagingOpening.read({
      ...props,
      staging: stagingInput,
      rig: (reference) => props.rig(reference, { drawn }),
    });
  if (declared.value === null)
    return answer(
      AutoMovieKinematicsFindingPlacing.read(declared).map(remapFinding),
      null,
    );
  const { reads: all, rigs } = declared.value;
  const continues: IAutoMovieStagedState | null = AutoMovieKinematicsStagingOpening.adopt(
    props.continues,
    rigs,
  );
  const whole: IAutoMovieResolvedStaging = continueStaging(
    declared.value.staging,
    continues,
  );
  const { id } = whole.staging;
  const played: ReturnType<typeof playStagingMotion> = playStagingMotion(
    passes,
    readLeg,
    demand,
  );
  if (played.success) {
    const { staging } = played.value.timed ?? { staging: whole };
    const worn: readonly AutoMovieKinematicsStepPlaying.IFinding[] = declare(
      staging,
      tellWorn(
        stagingInput.bodies,
        {
          compilation: { motion: played.value.motion, report: undefined as never },
          timed: played.value.timed,
        },
        isWornBy,
      ),
    );
    return answer(
      [
        ...AutoMovieKinematicsFindingPlacing.read(declared),
        ...played.value.findings,
        ...worn,
      ].map(remapFinding),
      played.value,
    );
  }
  const last: IAutoMovieResolvedStaging = played.value?.staging ?? whole;
  const standing: IPlayedStaging = standMotion(passes, last);
  return answer(
    [
      ...AutoMovieKinematicsFindingPlacing.read(declared),
      ...(played.value === null
        ? AutoMovieKinematicsFindingPlacing.read(played)
        : declare(last, AutoMovieKinematicsFindingPlacing.read(played))),
      ...declare(last, standing.findings),
    ].map(remapFinding),
    standing,
  );

  /** Read the staging with what is decided. */
  function readLeg(
    decided: readonly IAutoMovieResolvedDecision[],
  ): IAutoMovieStagingResult<
    AutoMovieKinematicsStepPlaying.ILegRead,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  > {
    const again: IAutoMovieStagingResult<
      IAutoMovieResolvedStaging,
      IAutoMovieResolvedStaging | null
    > =
      decided.length === 0
        ? { success: true, value: whole }
        : passes.readStaging(`${id}/${decided.length}`, {
            staging: stagingInput,
            rigs,
            decided,
            ...AutoMovieKinematicsStagingOpening.goOn(rigs, continues),
          });
    if (again.value === null)
      return {
        success: false,
        value: null,
        errors: AutoMovieKinematicsFindingPlacing.read(again),
      };
    const staging: IAutoMovieResolvedStaging = continueStaging(
      again.value,
      continues,
    );
    const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> =
      staging === declared.value!.staging
        ? { success: true, value: all }
        : AutoMovieKinematicsFindingPlacing.locate(
            staging,
            staging.statements,
            passes.findReads(`${id}/${decided.length}/played`, { staging }),
          );
    const errors: readonly AutoMovieKinematicsStepPlaying.IFinding[] = [
      ...AutoMovieKinematicsFindingPlacing.read(again),
      ...declare(staging, AutoMovieKinematicsFindingPlacing.read(reads)),
    ];
    if (!reads.success) return { success: false, value: null, errors };
    const value: AutoMovieKinematicsStepPlaying.ILegRead = {
      staging,
      reads: reads.value,
    };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  }
}

/** Fallback standing motion without eagerly building the staging report. */
function standMotion(
  passes: AutoMovieKinematicsStepPlaying.IPasses,
  staging: IAutoMovieResolvedStaging,
): IPlayedStaging {
  const { id, tolerance } = staging.staging;
  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [
    AutoMovieKinematicsFindingPlacing.write({
      kind: "missed",
      segments: [],
      value: null,
      expected: "A movement of this staging",
      reason: "No movement came out. Every body stands where it begins.",
      fix: "Mend what the other findings name.",
    }),
  ];
  const { seconds, missed } = passes.solveTimes(`${id}/standing`, {
    ...AutoMovieKinematicsTimeSetting.open(staging),
    durations: staging.durations,
    tolerance: tolerance.time,
    wanted: [],
  }).value;
  const settled: IAutoMovieResolvedStaging = AutoMovieKinematicsTimeSetting.settle(
    staging,
    seconds,
  );
  const cut: ReturnType<AutoMovieKinematicsStepPlaying.IPasses["cutPhases"]> =
    passes.cutPhases({
      staging: settled,
      seconds,
      missed,
    });
  const schedule: IAutoMovieResolvedSchedule = cut.value;
  if (!cut.success) findings.push(...cut.errors);
  const pieces: readonly IAutoMovieResolvedPieces[] =
    AutoMovieKinematicsMovementWriting.stand(
      { ...passes, tell: (finding) => findings.push(finding) },
      settled,
      seconds,
    );
  const written: IAutoMovieStagingResult<
    IAutoMovieStagedMotion,
    IAutoMovieStagedMotion
  > = AutoMovieKinematicsFindingPlacing.locate(
    settled,
    settled.statements,
    passes.writeMotion(`${id}/standing`, {
      staging: settled,
      schedule,
      pieces,
      loose: AutoMovieKinematicsLooseStopping.stiffen(settled, schedule),
      events: [],
    }),
  );
  const motion: IAutoMovieStagedMotion = written.value;
  if (!written.success) findings.push(...written.errors);
  return {
    motion,
    findings,
    reportBasis: {
      type: "standing",
      staging: settled,
      schedule,
    },
  };
}

/** Lead findings from their places in a text that was read to those in the declaration. */
function declare(
  staging: IAutoMovieResolvedStaging,
  findings: readonly AutoMovieKinematicsStepPlaying.IFinding[],
): readonly AutoMovieKinematicsStepPlaying.IFinding[] {
  return findings.map((finding) => ({
    ...finding,
    segments: AutoMovieKinematicsStagingReading.locate({
      staging,
      segments: finding.segments,
    }),
  }));
}

/** Combine findings into a staged result with the played motion. */
function answer(
  all: readonly AutoMovieKinematicsStepPlaying.IFinding[],
  value: IPlayedStaging | null,
): IAutoMovieStagingResult<IPlayedStaging, IPlayedStaging | null> {
  const findings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    AutoMovieKinematicsFindingPlacing.distinct(all);
  const errors: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    findings.filter(({ severity }) => severity === "error");
  const warnings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    findings.filter(({ severity }) => severity !== "error");
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0 && value !== null
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
