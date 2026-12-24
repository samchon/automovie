import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ISampled } from "../least-work/ISampled";
import type { ISampledRow } from "../least-work/ISampledRow";
import { poseStatement } from "../least-work/poseStatement";
import { weighRows } from "../least-work/weighRows";
import { measureStatement } from "../statement-measuring/measureStatement";
import type { followTie } from "./followTie";

/** Read a stated tie on a movement at one second, or say what is missing. */
export function sampleTie(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces" | "tracks">,
  number: number,
  followed: ReturnType<typeof followTie>,
  second: number,
  side: AutoMovieCompilerSide,
): ISampled | string {
  const { staging, schedule, tracks = [] } = props;
  const stood = poseStatement(props, number, second, side);
  if (typeof stood === "string") return stood;
  const tied: AutoMovieKinematicsStatementMeasuring.ITied | string | null =
    followed === null ? null : followed(second, side);
  if (typeof tied === "string") return tied;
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
