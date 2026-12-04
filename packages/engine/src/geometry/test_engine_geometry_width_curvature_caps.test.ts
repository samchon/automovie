import { AutoMovieEngineConstructionWidths } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionWidth,
  IAutoMovieConstructionWidths,
  IAutoMovieResult,
  IAutoMovieSolidJoin,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * A curvature width's `caps` bound its chord by a table round the loop, and the
 * share of the radius still bounds every chord.
 *
 * Fixture: a traced curve of eight points whose part surface is a cylinder and
 * whose tangent runs along the cylinder's axis, so the part's curvature across
 * the curve is one over the cylinder's radius, in closed form. The caps
 * alternate between 1 and 3 mm over four values.
 *
 * Scenarios:
 *
 * 1. On a 100 mm cylinder a share of 0.5 allows 50 mm, so the chords at the
 *    table's own parameters are its values.
 * 2. On a 4 mm cylinder the same share allows 2 mm, so the 3 mm caps give 2 mm
 *    and the 1 mm caps stay.
 * 3. Without caps the one cap holds all round.
 * 4. A table of three values, or with a value of zero, is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the cylinder's closed form, the table and each expected chord.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the chords the width owner returns at the table's parameters and its refusals.
 * @evidence contracts/development/testing.md#independent-expectations A cylinder's curvature across a line of its own direction is the reciprocal of its radius.
 * @evidence contracts/development/testing.md#distinguishing-cases The wide cylinder isolates the table, the narrow one the share, the capless width the constant and two malformed tables the admission.
 */
export function test_engine_geometry_width_curvature_caps(): void {
  const COUNT: number = 8;

  // The tangent runs along z, the cylinder's axis, at every phase v.
  function traced(radius: number): IAutoMovieConstructionWidths.ITraced {
    const surface: IAutoMovieSolidSurface = {
      name: "cylinder",
      jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => {
        const [c, s]: [number, number] = [Math.cos(v), Math.sin(v)];
        return {
          p: [radius * c, radius * s, u],
          u: [0, 0, 1],
          v: [-radius * s, radius * c, 0],
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: [-radius * c, -radius * s, 0],
        };
      },
      orientation: 1,
    };
    const tangent: AutoMovieVector3Tuple = [0, 0, 1];
    return {
      curve: {
        points: Array.from({ length: COUNT }, (_: unknown, k: number) => ({
          t: (2 * Math.PI * k) / COUNT,
          phi: 0.3,
          s: k,
          face: 0,
          y: 0,
          theta: 0,
          tangent,
        })),
      },
      part: surface,
      host: { name: "host", faces: [surface] },
      diff: false,
    } as unknown as IAutoMovieConstructionWidths.ITraced;
  }
  function chords(
    radius: number,
    part: IAutoMovieConstructionWidth,
  ): IAutoMovieResult<number[]> {
    const made: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"]> =
      AutoMovieEngineConstructionWidths.create(
        part,
        { type: "chord", value: 0.001 },
        true,
        traced(radius),
      );
    if (!made.success) return made;
    const law: IAutoMovieSolidJoin.IPartWidth = made.value.part;
    if (typeof law === "function" || law.type !== "sampled")
      throw new Error("a curvature width must give a sampled law");
    return {
      success: true,
      value: [0, 1, 2, 3].map((k: number): number =>
        law.width((Math.PI * k) / 2),
      ),
    };
  }
  function close(
    actual: IAutoMovieResult<number[]>,
    expected: number[],
  ): boolean {
    return (
      actual.success &&
      actual.value.every(
        (x: number, k: number): boolean => Math.abs(x - expected[k]!) < 1e-9,
      )
    );
  }
  function width(caps?: number[]): IAutoMovieConstructionWidth {
    return {
      type: "curvature",
      share: 0.5,
      cap: 0.0015,
      ...(caps === undefined ? {} : { caps }),
      end: null,
    };
  }

  const table: number[] = [0.001, 0.003, 0.001, 0.003];
  TestValidator.predicate(
    "the table bounds a wide cylinder",
    close(chords(100, width(table)), [1, 3, 1, 3]),
  );
  TestValidator.predicate(
    "the share bounds a narrow one",
    close(chords(4, width(table)), [1, 2, 1, 2]),
  );
  TestValidator.predicate(
    "one cap without a table",
    close(chords(100, width()), [1.5, 1.5, 1.5, 1.5]),
  );
  for (const bad of [
    [0.001, 0.002, 0.003],
    [0.001, 0, 0.001, 0.001],
  ]) {
    const refused: IAutoMovieResult<number[]> = chords(100, width(bad));
    TestValidator.predicate(
      "a malformed table is refused",
      !refused.success && refused.reason.includes("curvature caps"),
    );
  }
}
