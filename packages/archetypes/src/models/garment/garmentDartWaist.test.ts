import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";
import { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

/** The flat length of a sampled edge, in metres. */
function length(points: readonly IAutoMovieVector2[]): number {
  let sum: number = 0;
  for (let i: number = 1; i < points.length; ++i)
    sum += Math.hypot(
      points[i]!.x - points[i - 1]!.x,
      points[i]!.y - points[i - 1]!.y,
    );
  return sum;
}

function edge(
  cut: IAutoMovieGarmentCut,
  panel: string,
  id: string,
): IAutoMovieGarmentEdge {
  const found = cut.pattern.panels
    .find((one) => one.id === panel)
    ?.edges.find((one) => one.id === id);
  assert.ok(found, `${panel} has no edge "${id}"`);
  return found;
}

function even(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

const LEG: AutoMovieArchetypeTrousers.ILeg = {
  thigh: 0.5,
  ease: 0.04,
  knee: 0.34,
  kneeGirth: 0.38,
  hem: 0.4,
  passage: 0.33,
  inseam: 0.72,
};

/** The dart's stated intake, in metres, measured along the waist curve. */
const INTAKE: number = 0.02;

/** The waist of a quarter and its ease, in metres. */
const WAIST: number = 0.19;

/**
 * Tolerance in metres (2 mm) covering the two geometric approximations between
 * the undarted waist curve and the cut darted waist:
 *
 * 1. `waistDart` places `dartMouthIn` and `dartMouthOut` by arc length
 *    (`centre ± INTAKE / 2`) along the undarted waist curve, then closes the
 *    mouth as a straight chord whose sagitta gap below the arc is
 *    `INTAKE³ / (24 R²)` (~10⁻⁶ m for `INTAKE = 0.02 m` and waist radius `R ≈ 0.5–1 m`).
 * 2. `waistDart` replaces the two waist sub-arcs with separate cubic Béziers
 *    whose mouth handles are rotated square to the dart legs (tilted by
 *    `atan((INTAKE / 2) / depth) ≈ 0.10 rad` from the undarted curve) with
 *    handle length `chord / 3`, sampled into 12 (trousers) or 8 (skirt) chords.
 *    Re-shaping and chord sampling shift the inner band's length relative to
 *    the undarted arc by a fraction of a millimetre, while `fitPanels` equates
 *    the sum of the two sampled waist curves to `WAIST` within `weldDistance`.
 *    2 mm bounds both effects without masking a mis-placed dart or missing
 *    intake.
 */
const SLACK: number = 2e-3;

describe("the waist beside a dart", (): void => {
  for (const centre of [0.06, 0.08])
    it(`keeps the eased waist and the stated intake of trousers with the dart at ${centre}`, (): void => {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, {
        pockets: { front: true, back: true },
        density: 0.22658,
        waist: even(WAIST),
        waistEase: even(0),
        seat: even(0.23),
        seatEase: even(0.01),
        crotch: { front: 0.335, back: 0.355 },
        crotchEase: { front: 0, back: 0.01 },
        centre: { front: 0.01, back: 0.03 },
        rise: 0.32,
        depth: 0.17,
        band: 0.035,
        left: LEG,
        right: LEG,
        levels: [],
        darts: (["backLeft", "backRight"] as const).map((quarter) => ({
          quarter,
          intake: INTAKE,
          depth: 0.1,
          centre,
        })),
        allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
        segments: 12,
      }), compiler);
      assert.ok(cut.success, JSON.stringify(cut));
      for (const panel of ["leftBack", "rightBack"]) {
        const mouth: number = length(edge(cut.value, panel, "mouth").points);
        // An arc is never shorter than its chord, and the gap is the sagitta's
        // order, far under the slack.
        assert.ok(mouth <= INTAKE + 1e-9, `${panel}: chord ${mouth}`);
        assert.ok(INTAKE - mouth <= SLACK, `${panel}: chord ${mouth}`);
        // Both bands together are the eased waist, the mouth taking none of it.
        const bands: number =
          length(edge(cut.value, panel, "waistband.out").points) +
          length(edge(cut.value, panel, "waistband.in").points);
        assert.ok(
          Math.abs(bands - WAIST) <= SLACK,
          `${panel}: bands ${bands} against ${WAIST}`,
        );
        // The mouth stands its place from the centre seam, along the waist.
        const inner: number = length(
          edge(cut.value, panel, "waistband.in").points,
        );
        assert.ok(
          Math.abs(inner - (centre - INTAKE / 2)) <= SLACK,
          `${panel}: inner band ${inner} against ${centre - INTAKE / 2}`,
        );
      }
    }, 60_000);

  it("keeps the eased waist of each skirt quarter beside its dart", (): void => {
    const quarter = { waist: WAIST, hip: 0.24, centre: 0.07, depth: 0.09 };
    const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, {
      frontLeft: quarter,
      frontRight: quarter,
      backLeft: quarter,
      backRight: quarter,
      length: 0.5,
      hipDrop: 0.17,
      inclination: 6,
      flare: 1.1,
      lowAngle: 0,
      density: 0.22658,
      spacing: 0.06,
      allowances: { seam: 0.01, hem: 0.03, waist: 0.01 },
    }), compiler);
    assert.ok(cut.success, JSON.stringify(cut));
    for (const panel of ["front", "back"])
      for (const side of ["left", "right"]) {
        const bands: number =
          length(edge(cut.value, panel, `waist.${side}.in`).points) +
          length(edge(cut.value, panel, `waist.${side}.out`).points);
        assert.ok(
          Math.abs(bands - WAIST) <= SLACK,
          `${panel} ${side}: bands ${bands} against ${WAIST}`,
        );
      }
  }, 60_000);
});
