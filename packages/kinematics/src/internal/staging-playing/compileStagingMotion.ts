import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTimeSetting } from "../../services/AutoMovieKinematicsTimeSetting";
import { bindWeights } from "../leg-solving/bindWeights";
import { sameInput } from "../span-recalling/sameInput";
import type { IPlayedStaging } from "./IPlayedStaging";
import type { IStagingPlay } from "./IStagingPlay";
import { continueStaging } from "./continueStaging";
import { drawnBodies } from "./drawnBodies";
import { playStagingMotion } from "./playStagingMotion";
import { resolveDemand } from "./resolveDemand";

/**
 * Compile one staging into its playable motion and what its report is made of later.
 *
 * The report and the motion before the corrections are not worked out here. A rig is asked for how far it
 * is drawn outside its solids only where the staging keeps a clearance from what is drawn.
 */
export function compileStagingMotion(
  props: IStagingPlay,
): IAutoMovieStagingResult<IPlayedStaging, IPlayedStaging | null> {
  const { demand, inspect, placementStarts } = props;
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...props.passes,
    ...bindWeights(props.passes),
    // Both the opening and subsequent choices read the same placement defaults.
    readStaging: placementStarts?.length
      ? (unit, input) => props.passes.readStaging(unit, { ...input, placementStarts })
      : props.passes.readStaging,
  };
  const resolvedDemand = resolveDemand(demand);
  const stagingInput: IAutoMovieStaging = resolvedDemand.applyToStaging(
    props.staging,
  );
  // Non-null clearance already includes every body; inline rigs never invoke props.rig.
  const drawn = stagingInput.clearance === null &&
    stagingInput.bodies.some(({ rig }) => rig.type !== "rig")
    ? drawnBodies(stagingInput)
    : null;
  // A shared declaration gives every occurrence the same rig, including its offsets.
  type Reference = IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;
  const references = new Set<Reference | string>();
  const key = (
    { target, id, scope }: Reference,
  ): string => {
    let out = `${target.length}:${target}:${id.length}:${id}`;
    if (scope !== undefined && scope.length > 0) {
      out += `:${scope.length}`;
      for (const { type, id } of scope) out += `:${type.length}:${type}:${id.length}:${id}`;
    }
    return out;
  };
  if (drawn && drawn.size)
    for (const { id, rig } of stagingInput.bodies)
      if (drawn.has(id) && rig.type !== "rig" && !references.has(rig)) {
        references.add(rig);
        references.add(key(rig));
      }
  const declared: ReturnType<typeof AutoMovieKinematicsStagingOpening.read> =
    AutoMovieKinematicsStagingOpening.read({
      ...props,
      passes,
      staging: stagingInput,
      rig: (reference) =>
        props.rig(reference, {
          drawn: drawn === null ||
            (references.size > 0 && (references.has(reference) || references.has(key(reference)))),
        }),
    });
  if (declared.value === null)
    return answer(AutoMovieKinematicsFindingPlacing.read(declared), null);
  const { reads: all, rigs } = declared.value;
  const continues: IAutoMovieStagedState | null = AutoMovieKinematicsStagingOpening.adopt(
    props.continues,
    rigs,
  );
  const carried = new Map<string, number>();
  const whole: IAutoMovieResolvedStaging = continueStaging(
    declared.value.staging,
    continues,
    carried,
  );
  const { id } = whole.staging;
  const asked: IPlayedStaging.IAsked = {
    continues: props.continues,
    demand: demand ?? null,
    ...(props.ridingSupports?.length && { ridingSupports: props.ridingSupports }),
    ...(placementStarts?.length && { placementStarts }),
  };
  const before: IPlayedStaging | null =
    props.before?.asked && sameInput(props.before.asked, asked)
      ? props.before
      : null;
  const played: ReturnType<typeof playStagingMotion> = playStagingMotion(
    passes,
    readLeg,
    resolvedDemand,
    before,
    props.ridingSupports,
  );
  if (played.success) {
    const { staging } = played.value.timed ?? { staging: whole };
    const extra: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
      inspect === undefined
        ? []
        : declare(
            staging,
            inspect({
              bodies: stagingInput.bodies,
              motion: played.value.motion,
              timed: played.value.timed,
            }),
          );
    return answer(
      [
        ...AutoMovieKinematicsFindingPlacing.read(declared),
        ...played.value.findings,
        ...extra,
      ],
      withHandoff({ ...played.value, asked }),
    );
  }
  if (played.value.prefix !== undefined) {
    const { prefix } = played.value;
    const prefixStaging = prefix.timed?.staging ?? whole;
    const extra: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
      inspect === undefined
        ? []
        : declare(
            prefixStaging,
            inspect({
              bodies: stagingInput.bodies,
              motion: prefix.motion,
              timed: prefix.timed,
            }),
          );
    const failedFindings = played.value.reading === null
      ? AutoMovieKinematicsFindingPlacing.read(played)
      : declare(played.value.reading.staging, AutoMovieKinematicsFindingPlacing.read(played));
    return answer(
      [
        ...AutoMovieKinematicsFindingPlacing.read(declared),
        ...prefix.findings,
        ...failedFindings,
        ...extra,
      ],
      withHandoff({ ...prefix, asked }),
      false,
    );
  }
  const last: IAutoMovieResolvedStaging = played.value.reading?.staging ?? whole;
  passes.debit?.("attempts");
  passes.onFallback?.();
  const standing = standMotion(passes, last);
  const extra: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    inspect === undefined || standing.played === null
      ? []
      : declare(
          standing.staging,
          inspect({
            bodies: stagingInput.bodies,
            motion: standing.played.motion,
            timed: undefined,
          }),
        );
  return answer(
    [
      ...AutoMovieKinematicsFindingPlacing.read(declared),
      ...(played.value.reading === null
        ? AutoMovieKinematicsFindingPlacing.read(played)
        : declare(last, AutoMovieKinematicsFindingPlacing.read(played))),
      ...declare(standing.staging, standing.findings),
      ...extra,
    ],
    standing.played === null ? null : withHandoff({ ...standing.played, ...lent(before) }),
    false,
  );

  // Only the opening takes a state from outside. Decisions within the movement
  // do not add cuts. Project those starts after the writer has digested the motion.
  function withHandoff(value: IPlayedStaging): IPlayedStaging {
    if (!carried.size) return value;
    const { motion } = value;
    const indices = motion.bodies.map(({ id }) => carried.get(id) ?? -1);
    return indices.some((index) => index >= 0)
      ? { ...value, motion: { ...motion, carried: indices } }
      : value;
  }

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
    const staging: IAutoMovieResolvedStaging = again.value === whole
      ? whole
      : continueStaging(again.value, continues);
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

/**
 * What an edition of which nothing was played hands on: what it was lent itself. So a corrected declaration takes over
 * what the edition before the fault had, and editions that fail in a row add nothing to it.
 */
function lent(before: IPlayedStaging | null): Pick<IPlayedStaging, "legs" | "flights" | "asked"> {
  if (before === null) return {};
  const { legs, flights, asked } = before;
  return { ...(legs && { legs }), ...(flights && { flights }), ...(asked && { asked }) };
}

/** Fallback standing motion without eagerly building the staging report. */
function standMotion(
  passes: AutoMovieKinematicsStepPlaying.IPasses,
  staging: IAutoMovieResolvedStaging,
): {
  readonly played: IPlayedStaging | null;
  readonly staging: IAutoMovieResolvedStaging;
  readonly findings: readonly AutoMovieKinematicsStepPlaying.IFinding[];
} {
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
  const solvedTimes = passes.solveTimes(`${id}/standing`, {
    ...AutoMovieKinematicsTimeSetting.open(staging),
    durations: staging.durations,
    tolerance: tolerance.time,
    wanted: [],
  });
  findings.push(...AutoMovieKinematicsFindingPlacing.read(solvedTimes));
  const { seconds, missed } = solvedTimes.value;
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
  findings.push(...AutoMovieKinematicsFindingPlacing.read(cut));
  const pieces: readonly IAutoMovieResolvedPieces[] =
    AutoMovieKinematicsMovementWriting.stand(
      { ...passes, tell: (finding) => findings.push(finding) },
      settled,
      seconds,
    );
  const written: IAutoMovieStagingResult<
    IAutoMovieStagedMotion,
    IAutoMovieStagedMotion | null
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
  findings.push(...AutoMovieKinematicsFindingPlacing.read(written));
  const motion: IAutoMovieStagedMotion | null = written.value;
  if (motion === null) return { played: null, staging: settled, findings };
  return {
    staging: settled,
    findings,
    played: {
      motion,
      findings,
      reportBasis: {
        type: "standing",
        staging: settled,
        schedule,
      },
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
  maySucceed: boolean = true,
): IAutoMovieStagingResult<IPlayedStaging, IPlayedStaging | null> {
  const findings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    AutoMovieKinematicsFindingPlacing.distinct(all);
  const errors: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    findings.filter(({ severity }) => severity === "error");
  const warnings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    findings.filter(({ severity }) => severity !== "error");
  const beside = warnings.length === 0 ? {} : { warnings };
  return maySucceed && errors.length === 0 && value !== null
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
