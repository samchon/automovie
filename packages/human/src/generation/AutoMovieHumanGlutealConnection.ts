import { AutoMovieEngineLoftSectionNative } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanGlutealConnection,
  IAutoMovieHumanGlutealParent,
  IAutoMovieResult,
  IAutoMovieResultFailure,
} from "@automovie/interface";

import { AutoMovieHumanGlutealParent } from "./AutoMovieHumanGlutealParent";

/** A gluteal root/contact derived from its actual composite original parent. */
export namespace AutoMovieHumanGlutealConnection {
  /**
   * Derive the internal root from full local AP chords, keeping the independent
   * apex/footprint.
   */
  export function create(
    input: IAutoMovieHumanGlutealConnection.IInput,
  ): IAutoMovieResult<IAutoMovieHumanGlutealConnection.IConnection> {
    if (!input.footprint.every((edge: number): boolean => edge > 0))
      return fail("Gluteal connection needs a positive own footprint.");
    const parentResult: IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> =
      AutoMovieHumanGlutealParent.create(input.trunk, input.leg);
    if (!parentResult.success) return parentResult;
    const parent: IAutoMovieHumanGlutealParent.IParent = parentResult.value;
    const centreResult: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> =
      parent.chord(input.target[1], input.target[2]);
    if (!centreResult.success) return centreResult;
    const centre: IAutoMovieHumanGlutealParent.IChord[] = centreResult.value;
    if (centre.length !== 1)
      return fail("Gluteal apex has no unique source-supported parent AP chord.");
    const wall: AutoMovieVector3Tuple = [
      centre[0]!.back.x,
      input.target[1],
      input.target[2],
    ];
    const amplitude: number = wall[0] - input.target[0];
    if (Math.abs(amplitude) === Infinity || amplitude <= 0)
      return fail(`Gluteal parent leaves no positive public AP projection: ${amplitude} mm.`);
    const extents: number[] = [
      input.footprint[0],
      input.footprint[input.lateral === 1 ? 1 : 3],
      input.footprint[2],
      input.footprint[input.lateral === 1 ? 3 : 1],
    ];
    let read: ReturnType<typeof AutoMovieEngineLoftSectionNative.phase>;
    try {
      read = AutoMovieEngineLoftSectionNative.phase({
        extents,
        shoulders: [
          input.shoulder,
          input.shoulder,
          input.shoulder,
          input.shoulder,
        ],
      });
    } catch (error: unknown) {
      return fail(
        `Gluteal own footprint: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    function chordAt(phi: number): IAutoMovieResult<FootprintContact> {
      const local: ReturnType<typeof read> = read(phi);
      const y: number = wall[1] + local.p[0];
      const z: number = wall[2] + local.p[1];
      const chords: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> =
        parent.chord(y, z);
      if (!chords.success) return chords;
      return chords.value.length === 1
        ? { success: true, value: { y, z, chord: chords.value[0]! } }
        : fail(
            `Gluteal footprint phase ${phi} has no unique source-supported parent chord.`,
          );
    }
    let previous: [number, number] | null = null;
    const refinements: RootRefinement[] = [];
    for (let count: number = 32; count <= MAX_PHASES; count *= 2) {
      let lower: number = wall[0];
      let upper: number = Infinity;
      let lowerAt: RootLimit = {
        footprintPhase: null,
        boundary: centre[0]!.back,
      };
      let upperAt: RootLimit | null = null;
      for (let i: number = 0; i < count; i++) {
        const phase: number = (2 * Math.PI * i) / count;
        const contactResult: IAutoMovieResult<FootprintContact> = chordAt(
          phase,
        );
        if (!contactResult.success) return contactResult;
        const contact: FootprintContact = contactResult.value;
        if (contact.chord.back.x > lower)
          lowerAt = { footprintPhase: phase, boundary: contact.chord.back };
        if (contact.chord.front.x < upper)
          upperAt = { footprintPhase: phase, boundary: contact.chord.front };
        lower = Math.max(lower, contact.chord.back.x);
        upper = Math.min(upper, contact.chord.front.x);
      }
      if (Math.abs(lower) === Infinity || Math.abs(upper) === Infinity || upper <= lower)
        return fail(`Gluteal footprint has no common internal AP root interval: [${lower}, ${upper}] mm.`);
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
          ): IAutoMovieResult<IAutoMovieHumanGlutealConnection.IContact> {
            const value: IAutoMovieResult<FootprintContact> = chordAt(phi);
            if (!value.success) return value;
            const { y, z, chord }: FootprintContact = value.value;
            if (root[0] < chord.back.x || root[0] > chord.front.x)
              return fail(`Gluteal root leaves its actual parent at phase ${phi}.`);
            return { success: true, value: { point: [root[0], y, z], chord } };
          },
        } };
      }
      previous = [lower, upper];
    }
    return fail(`Gluteal root's bounded phase refinement did not reach its declared accuracy: ${JSON.stringify(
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
    )}`);
  }
}

/*
 * A refused gluteal connection with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}

/*
 * Numerical convergence budget for the internal root plane, one micrometre.
 */
const ROOT_ACCURACY: number = 1e-3;

/*
 * Bounded phase refinements are independent of rendering resolution.
 */
const MAX_PHASES: number = 1024;

/*
 * Own footprint coordinates with the actual parent contact interval.
 */
interface FootprintContact {
  /*
   * World height, mm.
   */
  y: number;
  /*
   * World across coordinate, mm.
   */
  z: number;
  /*
   * Actual composite original-parent interval.
   */
  chord: IAutoMovieHumanGlutealParent.IChord;
}

/*
 * A sampled limiting AP boundary and its exact queried footprint phase.
 */
interface RootLimit {
  /*
   * Null is the independent central wall constraint, rather than a footprint
   * sample.
   */
  footprintPhase: number | null;
  /*
   * Identical original source owner, physical station, phase and world AP
   * position.
   */
  boundary: IAutoMovieHumanGlutealParent.IBoundary;
}

/*
 * One completed numerical grid, retained only for a failed refinement's
 * provenance.
 */
interface RootRefinement {
  /*
   * Uniform footprint phase count.
   */
  phases: number;
  /*
   * Common AP interval, calibration mm.
   */
  interval: [number, number];
  /*
   * Largest change from the preceding nested grid, mm; absent on the first
   * grid.
   */
  change: number | null;
  /*
   * Source-owned limiting back boundary or independent central wall.
   */
  lower: RootLimit;
  /*
   * Source-owned limiting front boundary.
   */
  upper: RootLimit;
}
