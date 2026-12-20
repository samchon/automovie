import {
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryLoftViewSource,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftRelief,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultContext } from "../../result/humanResultContext";
import { humanResultFailure } from "../../result/humanResultFailure";
import type { IHumanSeatReliefField } from "./IHumanSeatReliefField";
import type { IHumanSeatReliefFrame } from "./IHumanSeatReliefFrame";
import { humanSeatReliefRead } from "./humanSeatReliefRead";

/**
 * The seat on one part, as MakeHuman puts it on its base mesh: its buttocks
 * target translates the vertices (makehuman `apps/humanmodifier.py`,
 * `algos3d.loadTranslationTarget`), here read as the setback of the skin along
 * each level line running front to back. A height along `-x` of the field at a
 * point's own level and place moves every part's points on one such line by
 * the same amount, so their order along it holds and the merged skin's back and
 * front stand where the field puts them, whichever part owns them.
 *
 * The window runs from the first to the last principal station whose ring
 * meets the field's levels, a station further each way, and round the whole
 * section from its front, where the front's setback is the field's. Its net
 * spaces its controls as the field spaces its samples, along the part and
 * round its longest ring, and each control takes the field at its own peak
 * through the part's base point there: Schoenberg's variation-diminishing
 * approximation (de Boor, A Practical Guide to Splines, chapter XI).
 *
 * @param name The relief's name.
 * @param part The base part.
 * @param field The person's sex's field.
 * @param frame Where the person puts the field's coordinates.
 * @returns The relief, null where no ring meets the field.
 */
export function humanSeatReliefCreate(
  name: string,
  part: IAutoMovieViewPart,
  field: IHumanSeatReliefField,
  frame: IHumanSeatReliefFrame,
): IAutoMovieResult<IAutoMovieLoftRelief | null, IAutoMovieGeometryError, null> {
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieGeometryLoftViewSource.create(part);
  if (prepared === null)
    return humanResultFailure(
      `${part.name}: the seat needs the part's prepared direct-fullness source.`,
      "$input.part", part.name, "a prepared direct-fullness source", "construction",
    );
  if (!prepared.success) return humanResultContext(prepared, part.name);
  const source: IAutoMovieLoftViewSource.ISource = prepared.value;

  // The base point at a station and phase.
  const rings: Map<number, IAutoMovieResult<(phase: number) => IRing, IAutoMovieGeometryError, null>> =
    new Map();
  function ring(
    station: number,
  ): IAutoMovieResult<(phase: number) => IRing, IAutoMovieGeometryError, null> {
    const cached = rings.get(station);
    if (cached !== undefined) return cached;
    const axis: ReturnType<IAutoMovieViewPart["axis"]["at"]> = part.axis.at(station);
    const values: ReturnType<typeof AutoMovieGeometryLoftViewRead.values> =
      AutoMovieGeometryLoftViewRead.values(source, station);
    let made: IAutoMovieResult<(phase: number) => IRing, IAutoMovieGeometryError, null>;
    if (!values.success) made = humanResultContext(values, part.name);
    else if (values.value.extents.every((value: number): boolean => value === 0))
      made = {
        success: true,
        value: (): IRing => ({ point: axis.origin, origin: axis.origin }),
      };
    else {
      const section: ReturnType<typeof AutoMovieCoreLoftSectionNative.point> =
        AutoMovieCoreLoftSectionNative.point(values.value);
      made = !section.success
        ? humanResultContext(section, part.name)
        : {
            success: true,
            value: (phase: number): IRing => {
              const read: ReturnType<typeof section.value> = section.value(phase);
              if (!read.success)
                throw new Error(`${part.name}: no section point at ${station} mm, ${phase} rad`);
              const [u, v]: readonly number[] = read.value;
              return {
                point: AutoMovieGeometrySolidVector.add(
                  axis.origin,
                  AutoMovieGeometrySolidVector.add(
                    AutoMovieGeometrySolidVector.scale(axis.u, u!),
                    AutoMovieGeometrySolidVector.scale(axis.v, v!),
                  ),
                ),
                origin: axis.origin,
              };
            },
          };
    }
    rings.set(station, made);
    return made;
  }

  // The front of the part and its stations from end to end.
  const [first, last]: readonly [number, number] = source.domain;
  const stations: number[] = [
    ...new Set([first, ...part.stations.filter((s: number): boolean => s > first && s < last), last]),
  ].sort((a: number, b: number): number => a - b);
  const middle = part.axis.at((first + last) / 2);
  const front: number = Math.atan2(
    AutoMovieGeometrySolidVector.dot([1, 0, 0], middle.v),
    AutoMovieGeometrySolidVector.dot([1, 0, 0], middle.u),
  );
  const span: number = frame.cervicale - frame.crotch;
  const low: number = frame.crotch + field.levels[0]! * span;
  const high: number = frame.crotch + field.levels.at(-1)! * span;
  const step: [number, number] = [
    (field.levels[1]! - field.levels[0]!) * span,
    (field.places[1]! - field.places[0]!) * frame.half,
  ];

  // The stations whose rings meet the field's levels, and the longest ring.
  const SAMPLES: number = part.samples;
  const met: number[] = [];
  let longest: number = 0;
  try {
    for (const [index, station] of stations.entries()) {
      const at = ring(station);
      if (!at.success) return at;
      const points: AutoMovieVector3Tuple[] = Array.from(
        { length: SAMPLES },
        (_: unknown, i: number): AutoMovieVector3Tuple =>
          at.value(front + (2 * Math.PI * i) / SAMPLES).point,
      );
      if (points.some((p: AutoMovieVector3Tuple): boolean => p[1] >= low && p[1] <= high))
        met.push(index);
      longest = Math.max(
        longest,
        points.reduce(
          (sum: number, p: AutoMovieVector3Tuple, i: number): number =>
            sum + AutoMovieGeometrySolidVector.distance(p, points[(i + 1) % SAMPLES]!),
          0,
        ),
      );
    }
  } catch (error: unknown) {
    return humanResultFailure(
      error instanceof Error ? error.message : String(error),
      "$input.part", part.name, "an admitted section at every principal station", "construction",
    );
  }
  if (met.length === 0) return { success: true, value: null };
  const start: number = stations[Math.max(0, met[0]! - 1)]!;
  const end: number = stations[Math.min(stations.length - 1, met.at(-1)! + 1)]!;

  // Control k peaks at the window fraction (k - 1) / (n - 3); the outer three
  // rings stay zero.
  const rows: number = Math.ceil((end - start) / step[0]) + 3;
  const columns: number = Math.ceil(longest / step[1]) + 3;
  const heights: number[] = [];
  try {
    for (let k: number = 0; k < rows; k++) {
      const inner: boolean = k >= 3 && k <= rows - 4;
      const station: number = start + ((end - start) * (k - 1)) / (rows - 3);
      const at = inner ? ring(station) : null;
      if (at !== null && !at.success) return at;
      for (let j: number = 0; j < columns; j++) {
        if (at === null || j < 3 || j > columns - 4) {
          heights.push(0);
          continue;
        }
        const { point, origin } = at.value(front + (2 * Math.PI * (j - 1)) / (columns - 3));
        heights.push(
          humanSeatReliefRead(
            point[0] < origin[0] ? field.back : field.front,
            field,
            (point[1] - frame.crotch) / span,
            Math.abs(point[2]) / frame.half,
          ) * frame.stature,
        );
      }
    }
  } catch (error: unknown) {
    return humanResultFailure(
      error instanceof Error ? error.message : String(error),
      "$input.part", part.name, "an admitted section at every control", "construction",
    );
  }
  return {
    success: true,
    value: {
      name,
      stations: { start, end },
      phases: { start: front, end: front + 2 * Math.PI },
      axis: [-1, 0, 0],
      rows,
      columns,
      heights,
    },
  };
}

/** A base point and its section's centre, world mm. */
interface IRing {
  point: AutoMovieVector3Tuple;
  origin: AutoMovieVector3Tuple;
}
