import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ISampled } from "../least-work/ISampled";
import type { ISampledRow } from "../least-work/ISampledRow";
import { prepareStatementPose } from "../least-work/prepareStatementPose";
import { weighRows } from "../least-work/weighRows";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { measureStatement } from "../statement-measuring/measureStatement";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IFollowedTie } from "./IFollowedTie";
import type { ITieGround } from "./ITieGround";
import { bindTie } from "./bindTie";
import type { followTie } from "./followTie";
import { groundTieAt } from "./groundTieAt";
import { measureTie } from "./measureTie";
import { prepareTieGround } from "./prepareTieGround";

/**
 * Read a stated tie on a movement at one second, or say what is missing.
 *
 * What follows a tie through the movement reads the bodies at that second, so they are not read again for the law.
 */
export function sampleTie(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces" | "tracks">,
  number: number,
  followed: ReturnType<typeof followTie>,
  second: number,
  side: AutoMovieCompilerSide,
  prepared?: ITieGround | null,
  poseAt: ReturnType<typeof prepareStatementPose> = prepareStatementPose(
    props,
    number,
  ),
): ISampled | string {
  const { staging, schedule, tracks = [] } = props;
  const looked: IFollowedTie.ILook | string | null = followed &&
    followed.look(second, side);
  if (looked !== null && typeof looked !== "string")
    return weighTie(staging, number, second, looked.scene, bindTie(followed!.ground, looked.tied), [...looked.findings]);
  const stood: ReturnType<typeof poseAt> = poseAt(second, side);
  if (typeof stood === "string") return stood;
  if (looked !== null) return looked;
  const tieGround: ITieGround | null = prepared ??
    prepareTieGround(staging, number);
  if (tieGround === null) {
    const measured = measureStatement({
      staging,
      statement: number,
      ...stood,
      second,
      side,
      seconds: schedule.seconds,
      ways: [],
      moved: [],
      tied: [],
      solids: null,
      bases: null,
      unknowns: [],
      tracks,
    });
    const [stands] = measured.success
      ? (measured.warnings ?? [])
      : measured.errors;
    if (stands !== undefined) return stands.reason;
    const { rows, drift } = measured.value;
    return weighRows(
      second,
      rows.map(
        ({ rate, ...row }, index: number): ISampledRow => ({
          ...row,
          change: drift?.[index] ?? null,
          leastRate: rate,
          mostRate: rate,
        }),
      ),
    );
  }
  const { ground, ask, findings } = groundTieAt(tieGround, {
    staging,
    second,
    side,
    seconds: schedule.seconds,
    kept: stood.kept,
    tracks,
    tied: null,
  });
  return weighTie(
    staging,
    number,
    second,
    ask && sweepScene(ground, stood.pose, []),
    ask,
    findings,
  );
}

/** Compare the bodies of a scene with the law of a tie. */
function weighTie(
  staging: IAutoMovieResolvedStaging,
  number: number,
  second: number,
  scene: IMeasuringScene | null,
  ask: ReturnType<typeof bindTie> | null,
  findings: StagedFinding[],
): ISampled | string {
  const compared: readonly IComparedRow[] = ask === null || scene === null
    ? []
    : measureTie(staging, scene, ask, number, findings);
  const measured = answerWith(compared, findings);
  const [stands] = measured.success
    ? (measured.warnings ?? [])
    : measured.errors;
  if (stands !== undefined) return stands.reason;
  const drift: Float64Array | null = compared.every(({ drifts }) => drifts)
    ? Float64Array.from(compared, ({ change }) => change[0]!)
    : null;
  return weighRows(
    second,
    compared.map(
      (
        { part, pair, value, unit, tolerance, asked: { least, most, leastRate, mostRate } },
        index: number,
      ): ISampledRow => {
        const rate: number = value - least <= most - value ? leastRate : mostRate;
        return {
          part,
          pair,
          value,
          unit,
          least,
          most,
          tolerance,
          change: drift?.[index] ?? null,
          leastRate: rate,
          mostRate: rate,
        };
      },
    ),
  );
}
