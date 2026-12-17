import {
  AutoMovieCoreLoftSectionNative,
  AutoMovieCoreMath,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanGlutealConnection,
  IAutoMovieHumanGlutealParent,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanResultFailure } from "../../result/humanResultFailure";
import { humanGlutealParentCreate } from "../gluteal-parent/humanGlutealParentCreate";

/**
 * Derive the internal root from full local AP chords, keeping the independent
 * apex/footprint.
 */
export function humanGlutealConnectionCreate(
  input: IAutoMovieHumanGlutealConnection.IInput,
): IAutoMovieResult<IAutoMovieHumanGlutealConnection.IConnection, IAutoMovieGeometryError, null> {
  if (!input.footprint.every((edge: number): boolean => edge > 0))
    return humanResultFailure(
      "Gluteal connection needs a positive own footprint.",
      "$input.footprint",
      input.footprint,
      "positive footprint edges",
      "construction",
    );
  const parentResult: IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent, IAutoMovieGeometryError, null> =
    humanGlutealParentCreate(input.trunk, input.leg);
  if (!parentResult.success) return parentResult;
  const parent: IAutoMovieHumanGlutealParent.IParent = parentResult.value;
  const centreResult: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[], IAutoMovieGeometryError, null> =
    parent.chord(input.target[1], input.target[2]);
  if (!centreResult.success) return centreResult;
  const centre: IAutoMovieHumanGlutealParent.IChord[] = centreResult.value;
  if (centre.length !== 1)
    return humanResultFailure(
      "Gluteal apex has no unique source-supported parent AP chord.",
      "$input.target",
      input.target,
      "one admitted source-supported AP chord",
      "construction",
    );
  const wall: AutoMovieVector3Tuple = [
    centre[0]!.back.x,
    input.target[1],
    input.target[2],
  ];
  const amplitude: number = wall[0] - input.target[0];
  if (Math.abs(amplitude) === Infinity || amplitude <= 0)
    return humanResultFailure(
      `Gluteal parent leaves no positive public AP projection: ${amplitude} mm.`,
      "$input.target",
      { target: input.target, amplitude },
      "positive local AP projection",
      "construction",
    );
  const extents: number[] = [
    input.footprint[0],
    input.footprint[input.lateral === 1 ? 1 : 3],
    input.footprint[2],
    input.footprint[input.lateral === 1 ? 3 : 1],
  ];
  const section: ReturnType<typeof AutoMovieCoreLoftSectionNative.phase> =
    AutoMovieCoreLoftSectionNative.phase({
      extents,
      shoulders: [
        input.shoulder,
        input.shoulder,
        input.shoulder,
        input.shoulder,
      ],
    });
  if (!section.success) return section;
  const read: typeof section.value = section.value;
  function chordAt(
    phi: number,
  ): IAutoMovieResult<FootprintContact, IAutoMovieGeometryError, null> {
    const sample: ReturnType<typeof read> = read(phi);
    if (!sample.success) return sample;
    const local: typeof sample.value = sample.value;
    const y: number = wall[1] + local.p[0];
    const z: number = wall[2] + local.p[1];
    const chords: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[], IAutoMovieGeometryError, null> =
      parent.chord(y, z);
    if (!chords.success) return chords;
    return chords.value.length === 1
      ? { success: true, value: { y, z, chord: chords.value[0]! } }
      : humanResultFailure(
        `Gluteal footprint phase ${phi} has no unique source-supported parent chord.`,
        "$input.footprint",
        { phi, y, z },
        "one source-supported AP chord at the footprint phase",
        "construction",
      );
  }
  let previous: [number, number] | null = null;
  let grid: FootprintContact[] = [];
  const refinements: RootRefinement[] = [];
  for (let count: number = 32; count <= MAX_PHASES; count *= 2) {
    let lower: number = wall[0];
    let upper: number = Infinity;
    let lowerAt: RootLimit = {
      footprintPhase: null,
      boundary: centre[0]!.back,
    };
    let upperAt: RootLimit | null = null;
    function include(phase: number, contact: FootprintContact): void {
      if (contact.chord.back.x > lower)
        lowerAt = { footprintPhase: phase, boundary: contact.chord.back };
      if (contact.chord.front.x < upper)
        upperAt = { footprintPhase: phase, boundary: contact.chord.front };
      lower = Math.max(lower, contact.chord.back.x);
      upper = Math.min(upper, contact.chord.front.x);
    }
    const step: number = (2 * Math.PI) / count;
    const next: FootprintContact[] = [];
    for (let i: number = 0; i < count; i++) {
      const retained: FootprintContact | undefined =
        i % 2 === 0 ? grid[i / 2] : undefined;
      if (retained !== undefined) next.push(retained);
      else {
        const sample: ReturnType<typeof chordAt> = chordAt(i * step);
        if (!sample.success) return sample;
        next.push(sample.value);
      }
      include(i * step, next[i]!);
    }
    grid = next;
    // Derived: the union can switch from trunk to leg at a sharp extremum.
    // Bracket each local limit on the periodic grid and refine it without
    // derivatives. Keep every sampled constraint, including both endpoints.
    // Brent's argument tolerance is in radians. The independent grid-to-grid
    // check below still measures the resulting AP bounds in millimetres.
    for (const edge of ["back", "front"] as const) {
      const sign: number = edge === "back" ? -1 : 1;
      for (let i: number = 0; i < count; i++) {
        const x: number = sign * grid[i]!.chord[edge].x;
        const a: number = sign * grid[(i + count - 1) % count]!.chord[edge].x;
        const b: number = sign * grid[(i + 1) % count]!.chord[edge].x;
        if (x > a || x > b || (x === a && x === b)) continue;
        let failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | undefined;
        AutoMovieCoreMath.bracketedMinimum(
          (phase: number): number => {
            if (failure !== undefined) return Infinity;
            const sample: ReturnType<typeof chordAt> = chordAt(phase);
            if (!sample.success) {
              failure = sample;
              return Infinity;
            }
            include(phase, sample.value);
            return sign * sample.value.chord[edge].x;
          },
          (i - 1) * step,
          (i + 1) * step,
          Math.sqrt(Number.EPSILON),
        );
        if (failure !== undefined) return failure;
      }
    }
    if (
      Math.abs(lower) === Infinity ||
      Math.abs(upper) === Infinity ||
      upper <= lower
    )
      return humanResultFailure(
        `Gluteal footprint has no common internal AP root interval: [${lower}, ${upper}] mm.`,
        "$input.footprint",
        { lower, upper },
        "a common internal AP root interval",
        "construction",
      );
    if (upperAt !== null)
      refinements.push({
        phases: count,
        interval: [lower, upper],
        change:
          previous === null
            ? null
            : Math.max(
                Math.abs(lower - previous[0]),
                Math.abs(upper - previous[1]),
              ),
        lower: lowerAt,
        upper: upperAt,
      });
    if (
      previous !== null &&
      Math.max(
        Math.abs(lower - previous[0]),
        Math.abs(upper - previous[1]),
      ) <= ROOT_ACCURACY
    ) {
      const root: AutoMovieVector3Tuple = [
        (lower + upper) / 2,
        wall[1],
        wall[2],
      ];
      return { success: true, value: {
        parent,
        wall,
        normal: [-1, 0, 0],
        amplitude,
        root,
        embed: root[0] - wall[0],
        rootInterval: [lower, upper],
        phases: count,
        contact(
          phi: number,
        ): IAutoMovieResult<IAutoMovieHumanGlutealConnection.IContact, IAutoMovieGeometryError, null> {
          const value: IAutoMovieResult<FootprintContact, IAutoMovieGeometryError, null> = chordAt(phi);
          if (!value.success) return value;
          const { y, z, chord }: FootprintContact = value.value;
          if (root[0] < chord.back.x || root[0] > chord.front.x)
            return humanResultFailure(
              `Gluteal root leaves its actual parent at phase ${phi}.`,
              "$input.footprint",
              phi,
              "a root inside its actual parent at the phase",
              "construction",
            );
          return { success: true, value: { point: [root[0], y, z], chord } };
        },
      } };
    }
    previous = [lower, upper];
  }
  return humanResultFailure(
    `Gluteal root's bounded phase refinement did not reach its declared accuracy: ${JSON.stringify(
    {
      accuracy: ROOT_ACCURACY,
      parents: parent.sources.map(
        (
          field: (typeof parent.sources)[number],
        ): { name: string; domain: readonly [number, number] } => ({
          name: field.part.name,
          domain: field.source.domain,
        }),
      ),
      target: input.target,
      footprint: input.footprint,
      shoulder: input.shoulder,
      lateral: input.lateral,
      wall,
      refinements,
    },
  )}`,
    "$input.footprint",
    input.footprint,
    "a root within the declared phase tolerance",
    "construction",
  );
}

/**
 * Numerical convergence budget for the internal root plane, one micrometre.
 */
const ROOT_ACCURACY: number = 1e-3;

/**
 * Bounded phase refinements are independent of rendering resolution.
 */
const MAX_PHASES: number = 1024;

/**
 * Own footprint coordinates with the actual parent contact interval.
 */
interface FootprintContact {
  /**
   * World height, mm.
   */
  y: number;
  /**
   * World across coordinate, mm.
   */
  z: number;
  /**
   * Actual composite original-parent interval.
   */
  chord: IAutoMovieHumanGlutealParent.IChord;
}

/**
 * A sampled limiting AP boundary and its exact queried footprint phase.
 */
interface RootLimit {
  /**
   * Null is the independent central wall constraint, rather than a footprint
   * sample.
   */
  footprintPhase: number | null;
  /**
   * Identical original source owner, physical station, phase and world AP
   * position.
   */
  boundary: IAutoMovieHumanGlutealParent.IBoundary;
}

/**
 * One completed numerical grid, retained only for a failed refinement's
 * provenance.
 */
interface RootRefinement {
  /**
   * Uniform footprint phase count.
   */
  phases: number;
  /**
   * Common AP interval, calibration mm.
   */
  interval: [number, number];
  /**
   * Largest change from the preceding nested grid, mm; absent on the first
   * grid.
   */
  change: number | null;
  /**
   * Source-owned limiting back boundary or independent central wall.
   */
  lower: RootLimit;
  /**
   * Source-owned limiting front boundary.
   */
  upper: RootLimit;
}
