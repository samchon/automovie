import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";
import type { CapReading } from "./CapReading";
import type { ILoftViewSample } from "./ILoftViewSample";
import { SPLIT } from "./SPLIT";
import { cap } from "./cap";
import { chained } from "./chained";
import { structure } from "./structure";

/** Each read produces a fresh sample. Label only the outlines that fail. */
export function sampleLoftViewSource<T>(
  source: IAutoMovieLoftViewSource.ISource,
  station: number,
  read: (
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
    label: (index: number) => string,
    index: number,
  ) => IAutoMovieResult<T, IAutoMovieGeometryError, null>,
  scale: (value: T, sign: number) => T,
  add: (first: T, second: T) => T,
  blend: (value: T, cap: CapReading) => T,
): IAutoMovieResult<ILoftViewSample<T>, IAutoMovieGeometryError, null> {
  const accepted: ReturnType<typeof structure> = structure(source);
  const describe = (reason: string): string => `View source at station ${station} mm: ${reason}`;
  if (!accepted.success) return mapGeometryFailureReason(accepted, describe);
  let errors: IAutoMovieGeometryError[] | undefined;
  let warnings: IAutoMovieGeometryError[] | undefined =
    accepted.warnings === undefined ? undefined : [...accepted.warnings];

  /** Read an ordered list of equally owned outlines. */
  function list(
    outlines: readonly IAutoMovieViewOutline.IOutline[],
    label: (index: number) => string,
    map?: (value: T, index: number) => T,
  ): T[] {
    const values: T[] = [];
    for (let index: number = 0; index < outlines.length; ++index) {
      const sampled: IAutoMovieResult<T, IAutoMovieGeometryError, null> =
        read(outlines[index]!, station, label, index);
      if (sampled.success)
        values.push(map === undefined ? sampled.value : map(sampled.value, index));
      else (errors ??= []).push(...mapGeometryFailureReason(sampled, describe).errors);
      if (sampled.warnings !== undefined)
        (warnings ??= []).push(...sampled.warnings);
    }
    return values;
  }

  const extents: T[] = list(
    source.extents,
    (q: number): string => `extent ${q}`,
    (value: T, q: number): T => q < 2 ? value : scale(value, -1),
  );
  const fullness: IAutoMovieLoftViewSource.ISource["fullness"] = source.fullness;
  let shoulders: T[];
  if (fullness.kind === "top")
    shoulders =
      list(fullness.shoulders, (q: number): string => `top shoulder ${q}`);
  else {
    const owner: T | undefined = list(
      [fullness.owner],
      (): string => "shoulder",
    )[0];
    const departures: T[] | null = fullness.departures === null
      ? null
      : list(fullness.departures, (q: number): string => `departure ${q}`);
    shoulders = owner === undefined ? []
      : departures === null ? [owner, owner, owner, owner]
      : departures.map((departure: T): T => add(owner, departure));
  }
  // Chain shoulders keep their authored shape even inside an active cap.
  const w: CapReading | undefined =
    source.caps.length === 0 || chained(source)
      ? undefined
      : cap(source.caps, station);
  if (w?.active === true) {
    for (let q: number = 0; q < shoulders.length; ++q)
      shoulders[q] = blend(shoulders[q]!, w);
  } else if (fullness.kind === "shoulder" && fullness.departures === null) {
    // Only the single-owner case aliases one jet across the quarters.
    for (let q: number = 1; q < shoulders.length; ++q)
      shoulders[q] = scale(shoulders[q]!, 1);
  }
  const output: ILoftViewSample<T> = { extents, shoulders };
  if (fullness.kind === "top") {
    if (fullness.touch !== null)
      output.touch = list(fullness.touch, (q: number): string => `touch ${q}`);
    if (fullness.splits !== null)
      output.splits = fullness.splits.map((
        split: readonly IAutoMovieViewOutline.IOutline[],
        q: number,
      ): T[] =>
        list(split, (k: number): string => `split ${q} ${SPLIT[k]}`),
      );
    if (fullness.pieces !== null)
      output.pieces = fullness.pieces.map((
        quarter: readonly (readonly IAutoMovieViewOutline.IOutline[])[],
        q: number,
      ): T[][] =>
        quarter.map((
          split: readonly IAutoMovieViewOutline.IOutline[],
          j: number,
        ): T[] =>
          list(split, (k: number): string => `quarter ${q} point ${j} ${SPLIT[k]}`),
        ),
      );
  }
  if (warnings === undefined || warnings.length === 0)
    return errors === undefined
      ? { success: true, value: output }
      : { success: false, value: null, errors };
  return errors === undefined
    ? { success: true, value: output, warnings }
    : { success: false, value: null, errors, warnings };
}
