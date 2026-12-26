import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ISampled } from "../least-work/ISampled";
import type { ISampledRow } from "../least-work/ISampledRow";
import { poseStatement } from "../least-work/poseStatement";
import { weighRows } from "../least-work/weighRows";
import { answerWith } from "../staged-answers/answerWith";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import { measureStatement } from "../statement-measuring/measureStatement";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { ITieGround } from "./ITieGround";
import type { followTie } from "./followTie";
import { groundTieAt } from "./groundTieAt";
import { measureTie } from "./measureTie";
import { prepareTieGround } from "./prepareTieGround";

/** Read a stated tie on a movement at one second, or say what is missing. */
export function sampleTie(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces" | "tracks">,
  number: number,
  followed: ReturnType<typeof followTie>,
  second: number,
  side: AutoMovieCompilerSide,
  prepared?: ITieGround | null,
  stood: ReturnType<typeof poseStatement> = poseStatement(props, number, second, side),
): ISampled | string {
  const { staging, schedule, tracks = [] } = props;
  if (typeof stood === "string") return stood;
  const tied: AutoMovieKinematicsStatementMeasuring.ITied | string | null =
    followed === null ? null : followed(second, side);
  if (typeof tied === "string") return tied;
  const tieGround: ITieGround | null =
    prepared ?? followed?.ground ?? prepareTieGround(staging, number);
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
      tied: tied === null ? [] : [tied],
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
    tied,
  });
  const compared: readonly IComparedRow[] = ask === null
    ? []
    : measureTie(
        staging,
        sweepScene(ground, stood.pose, []),
        ask,
        number,
        findings,
      );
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
