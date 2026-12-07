import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieCheckExposureContinuity, IAutoMovieColor, IAutoMovieLight, IAutoMovieMeterIlluminance, IAutoMovieQuaternion, IAutoMovieSceneEnvironment, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { aimedLight } from "../internal/test/engine/aimedLight";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineExposure } from "./AutoMovieEngineExposure";

/**
 * Irradiance at `point` from a Lambertian panel of luminance `intensity`, by a
 * midpoint grid over the panel: `Σ L max(0, n·ω) max(0, f·(−ω)) / r² ΔA`, with
 * `ω` the unit direction from the point to the cell and `f` the panel's
 * emitting direction. Cells on the plane's lower side contribute nothing
 * through `max(0, n·ω)`.
 */
function quadrature(
  light: IAutoMovieLight,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  cellsU: number,
  cellsV: number,
): number {
  if (light.type !== "area") return 0;
  const q: IAutoMovieQuaternion = light.transform.rotation;
  function rotate(v: IAutoMovieVector3): IAutoMovieVector3 {
    // v' = v + 2w (q × v) + 2 q × (q × v), for unit q.
    const t: IAutoMovieVector3 = {
      x: 2 * (q.y * v.z - q.z * v.y),
      y: 2 * (q.z * v.x - q.x * v.z),
      z: 2 * (q.x * v.y - q.y * v.x),
    };
    return {
      x: v.x + q.w * t.x + (q.y * t.z - q.z * t.y),
      y: v.y + q.w * t.y + (q.z * t.x - q.x * t.z),
      z: v.z + q.w * t.z + (q.x * t.y - q.y * t.x),
    };
  }
  const ax: IAutoMovieVector3 = rotate({ x: 1, y: 0, z: 0 });
  const ay: IAutoMovieVector3 = rotate({ x: 0, y: 1, z: 0 });
  const front: IAutoMovieVector3 = rotate({ x: 0, y: 0, z: -1 });
  const c: IAutoMovieVector3 = light.transform.translation;
  const area: number = (light.width * light.height) / (cellsU * cellsV);
  let sum: number = 0;
  for (let i: number = 0; i < cellsU; ++i)
    for (let j: number = 0; j < cellsV; ++j) {
      const u: number = ((i + 0.5) / cellsU - 0.5) * light.width;
      const v: number = ((j + 0.5) / cellsV - 0.5) * light.height;
      const d: IAutoMovieVector3 = {
        x: c.x + ax.x * u + ay.x * v - point.x,
        y: c.y + ax.y * u + ay.y * v - point.y,
        z: c.z + ax.z * u + ay.z * v - point.z,
      };
      const r2: number = d.x * d.x + d.y * d.y + d.z * d.z;
      const r: number = Math.sqrt(r2);
      const receive: number = Math.max(
        0,
        (normal.x * d.x + normal.y * d.y + normal.z * d.z) / r,
      );
      const emit: number = Math.max(
        0,
        -(front.x * d.x + front.y * d.y + front.z * d.z) / r,
      );
      sum += (receive * emit * area) / r2;
    }
  return light.intensity * sum;
}

describe("AutoMovieEngineExposure", (): void => {
  test("meterIlluminance sums the illuminance a set of lights puts on a surface", (): void => {
    /** Rounding of a few products. */
    const ROUNDING: number = 1e-12;

    /** White light, luminance weights summing to one. */
    const WHITE: IAutoMovieColor = { r: 1, g: 1, b: 1, a: null, hex: null };

    /** A light of a type at a place facing a rotation. */
    function light(
      type: "point" | "directional" | "spot",
      intensity: number,
      place: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
      color: IAutoMovieColor = WHITE,
    ): IAutoMovieLight {
      const transform: IAutoMovieLight["transform"] = {
        translation: place,
        rotation,
        scale: { x: 1, y: 1, z: 1 },
      };
      return type === "directional"
        ? { id: type, type, transform, color, intensity }
        : type === "point"
          ? { id: type, type, transform, color, intensity, range: 0 }
          : {
              id: type,
              type,
              transform,
              color,
              intensity,
              range: 0,
              coneAngle: 30,
            };
    }

    /** The illuminance on a surface at the origin facing +Y. */
    function lux(
      lights: IAutoMovieLight[],
      point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
    ): number {
      return AutoMovieEngineExposure.meterAutoMovieIlluminance({
        lights,
        point,
        normal: { x: 0, y: 1, z: 0 },
      }).lux;
    }

    /** Facing straight down, -Y. */
    const DOWN: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      -90,
    );

    const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    assert.equal(
      nclose(
        lux([light("point", 100, { x: 0, y: 2, z: 0 }, identity)]),
        25,
        ROUNDING,
      ),
      true,
      "a point light",
    );
    assert.equal(
      nclose(
        lux([light("point", 100, { x: 0, y: 2, z: 2 }, identity)]),
        (100 * Math.SQRT1_2) / 8,
        ROUNDING,
      ) && lux([light("point", 100, { x: 0, y: -2, z: 0 }, identity)]) === 0,
      true,
      "an oblique and a lower point light",
    );
    assert.equal(
      nclose(
        lux([light("directional", 80, { x: 0, y: 5, z: 0 }, DOWN)]),
        80,
        ROUNDING,
      ) &&
        nclose(
          lux([
            light("directional", 100, { x: 0, y: 5, z: 0 }, DOWN, {
              r: 1,
              g: 0,
              b: 0,
              a: null,
              hex: null,
            }),
          ]),
          21.26,
          ROUNDING,
        ),
      true,
      "directional and coloured",
    );
    const spot: IAutoMovieLight = light("spot", 100, { x: 0, y: 2, z: 0 }, DOWN);
    assert.equal(
      nclose(lux([spot]), 25, ROUNDING) &&
        lux([spot], { x: 5, y: 0, z: 0 }) === 0,
      true,
      "a spot inside and outside its cone",
    );
    const both: IAutoMovieMeterIlluminance.IResult =
      AutoMovieEngineExposure.meterAutoMovieIlluminance({
        lights: [
          light("point", 100, { x: 0, y: 2, z: 0 }, identity),
          light("directional", 80, { x: 0, y: 5, z: 0 }, DOWN),
        ],
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      });
    assert.equal(
      nclose(both.lux, 105, ROUNDING) &&
        both.contributions
          .map((entry: { light: string }): string => entry.light)
          .join() === "point,directional" &&
        both.unmetered.length === 0,
      true,
      "the sum and its parts",
    );
    assert.equal(
      throwsError(
        (): unknown =>
          AutoMovieEngineExposure.meterAutoMovieIlluminance({
            lights: [],
            point: { x: 0, y: 0, z: 0 },
            normal: { x: 0, y: 0, z: 0 },
          }),
        "non-zero",
      ),
      true,
      "a zero normal",
    );
  });

  test("report exposure jumps between consecutive cuts of one screenplay scene", (): void => {
    const kitchen: string = "INT. KITCHEN - NIGHT";
    const cuts: IAutoMovieCheckExposureContinuity.ICut[] = [
      { index: 0, group: kitchen, ev100: 5.0 },
      { index: 1, group: kitchen, ev100: 5.2 },
      { index: 2, group: kitchen, ev100: 6.0 },
      { index: 3, group: kitchen, ev100: 8.0, change: true },
    ];
    const expected: IAutoMovieCheckExposureContinuity.IFinding[] = [
      {
        group: kitchen,
        previousIndex: 1,
        previousEv100: 5.2,
        index: 2,
        ev100: 6.0,
      },
    ];
    assert.deepEqual(
      AutoMovieEngineExposure.checkAutoMovieExposureContinuity({ cuts }),
      expected,
      "one jump between the second and third cuts",
    );

    assert.deepEqual(
      AutoMovieEngineExposure.checkAutoMovieExposureContinuity({
        cuts: [
          cuts[0]!,
          cuts[1]!,
          { index: 7, group: "EXT. STREET - DAY", ev100: 14.5 },
          cuts[2]!,
          cuts[3]!,
        ],
      }),
      expected,
      "an interleaved location is compared only with its own cuts",
    );

    assert.deepEqual(
      [
        AutoMovieEngineExposure.checkAutoMovieExposureContinuity({
          cuts,
          tolerance: 1,
        }),
        AutoMovieEngineExposure.checkAutoMovieExposureContinuity({
          cuts: [
            { index: 0, group: kitchen, ev100: 5 },
            { index: 1, group: kitchen, ev100: 5.5 },
          ],
          tolerance: 0.5,
        }),
      ],
      [[], []],
      "a wider tolerance reports nothing, and the boundary is allowed",
    );

    assert.equal(
      throwsError(
        (): IAutoMovieCheckExposureContinuity.IFinding[] =>
          AutoMovieEngineExposure.checkAutoMovieExposureContinuity({
            cuts: [cuts[0]!, { ...cuts[1]!, index: 0 }],
          }),
        "index 0",
      ),
      true,
      "two cuts with one index are refused",
    );
  });

  /**
   * Meter an area panel by Lambert's polygon formula, clipped to the measured
   * plane's upper half-space.
   *
   * Scenarios:
   *
   * 1. A 1 m × 1 m panel of 1000 nits centred 1 m above the point and facing it
   *    meters the closed form for a square, E = L × 4 × (a / √(1 + a²)) × atan(a
   *    / √(1 + a²)) with a = 0.5, 752.2 lux, within 0.1 %.
   * 2. The same panel facing away meters 0, since a panel emits toward its local -Z
   *    only.
   * 3. A 2 m × 1 m panel tilted 50 degrees and set beside a plane it straddles, so
   *    part of it lies below the plane, meters within 0.5 % of a direct
   *    quadrature of `L cos θr cos θe / r²` over the panel's area restricted to
   *    the plane's upper side.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls the exported meter with an area light and compares its total with closed forms and an independent area quadrature; a missing clip, a wrong winding sign or a two-sided panel changes the value well beyond the tolerance.
   * @evidence contracts/development/testing.md#independent-expectations The square case is the issue's closed form for a centred square; the straddling case integrates the radiometric definition of irradiance from a Lambertian emitter over a 400 × 200 midpoint grid, which shares no code with the polygon formula; 0.5 % bounds that grid's discretisation error.
   * @evidence contracts/development/common.md#meaningful-documentation A front-facing square panel supplies a hand-computed illuminance witness. The back face reads zero, and a tilted panel exercises integration across the plane.
   */
  test("meter an area panel by Lambert's polygon formula, clipped to the measured plane's upper half-space", (): void => {
    const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    function panel(
      centre: IAutoMovieVector3,
      direction: IAutoMovieVector3,
      width: number,
      height: number,
    ): IAutoMovieLight {
      return aimedLight({
        id: "panel",
        intensity: 1000,
        position: centre,
        direction,
        kind: { type: "area", width, height },
      });
    }
    function lux(light: IAutoMovieLight, normal: IAutoMovieVector3): number {
      return AutoMovieEngineExposure.meterAutoMovieIlluminance({
        lights: [light],
        point,
        normal,
      }).lux;
    }

    // 1. Centred square.
    const k: number = 0.5 / Math.sqrt(1 + 0.25);
    const square: number = 1000 * 4 * k * Math.atan(k);
    const facing: number = lux(
      panel({ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }, 1, 1),
      up,
    );
    assert.ok(Math.abs(facing - square) <= 0.001 * square &&
        Math.abs(facing - 752.2) <= 0.001 * 752.2, "a centred square meters its closed form within 0.1 %");

    // 2. Facing away.
    assert.deepEqual(lux(panel({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }, 1, 1), up), 0, "a panel facing away meters nothing");

    // 3. Straddling the plane, against a quadrature.
    const tilt: number = (50 * Math.PI) / 180;
    const direction: IAutoMovieVector3 = {
      x: -Math.sin(tilt),
      y: -Math.cos(tilt) * 0.3,
      z: Math.cos(tilt),
    };
    const centre: IAutoMovieVector3 = { x: 1.2, y: 0.2, z: -0.9 };
    const light: IAutoMovieLight = panel(centre, direction, 2, 1);
    const metered: number = lux(light, up);
    const reference: number = quadrature(light, point, up, 400, 200);
    assert.ok(reference > 0 && Math.abs(metered - reference) <= 0.005 * reference, "a panel partly below the plane meters its clipped integral");
  });

  /**
   * Meter the punctual light terms the beauty pass draws, the unitless image
   * lighting, and the incident-light EV100.
   *
   * Scenarios:
   *
   * 1. A directional light of 100000 lux travelling 60 degrees from the reversed
   *    normal meters 50000 lux (cos 60 = 0.5).
   * 2. A 1000 cd point light 2 m away along the normal meters 250 lux with no range,
   *    and 250 × (1 − 0.5⁴)² = 219.73 lux with `range: 4`; beyond its range it
   *    meters 0.
   * 3. A 1000 cd spot 2 m away with `coneAngle: 30`, the normal facing it, meters
   *    250 lux with the point 20 degrees off its axis and 0 lux at 40 degrees.
   * 4. A directional light of 1000 lux coloured (1, 0.5, 0) meters its Rec. 709
   *    luma, 1000 × (0.2126 + 0.5 × 0.7152) = 570.2 lux; a light behind the plane
   *    meters 0; contributions keep the lights' order and ids and sum to the
   *    total.
   * 5. An environment with an image lists `environmentImage` as unmetered with no
   *    value; one with `image: null`, or none, lists nothing.
   * 6. `incidentEv100(100000)` is log2(40000) = 15.288; zero lux is refused; a zero
   *    normal is refused.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls the exported meter and EV100 function on explicit lights and reads totals, per-light contributions and unmetered entries; a wrong cosine sign, a missing range window, a cone measured from the wrong axis, an ignored colour or a dropped image entry changes a value.
   * @evidence contracts/development/testing.md#independent-expectations Values are the issue's hand computations from the cosine law, the inverse square law, the renderer's documented range window and the ISO 2720 meter equation; the luma weights are Rec. 709's.
   * @evidence contracts/development/common.md#meaningful-documentation Directional, point and spot sources exercise angle, range and cone rules. Luma, an unmetered environment image and EV100 conversion provide independent output cases.
   */
  test("meter the punctual light terms the beauty pass draws, the unitless image lighting, and the incident-light EV100", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    function meter(
      lights: IAutoMovieLight[],
      environment?: IAutoMovieSceneEnvironment | null,
    ): IAutoMovieMeterIlluminance.IResult {
      return AutoMovieEngineExposure.meterAutoMovieIlluminance({
        lights,
        point: origin,
        normal: up,
        environment,
      });
    }
    const radians: number = Math.PI / 180;

    // 1. Directional at 60 degrees.
    const sun: IAutoMovieLight = aimedLight({
      id: "sun",
      intensity: 100000,
      position: origin,
      direction: { x: Math.sin(60 * radians), y: -Math.cos(60 * radians), z: 0 },
      kind: { type: "directional" },
    });
    assert.ok(nclose(meter([sun]).lux, 50000, 1e-6), "a directional light at 60 degrees meters half its lux");

    // 2. Point light with and without range.
    function point(range: number, height: number): IAutoMovieLight {
      return aimedLight({
        id: "lamp",
        intensity: 1000,
        position: { x: 0, y: height, z: 0 },
        direction: { x: 0, y: -1, z: 0 },
        kind: { type: "point", range },
      });
    }
    assert.ok(nclose(meter([point(0, 2)]).lux, 250, 1e-9), "a 1000 cd lamp 2 m away meters 250 lux");
    assert.ok(nclose(meter([point(4, 2)]).lux, 250 * (1 - 0.5 ** 4) ** 2, 1e-9) &&
        nclose(meter([point(4, 2)]).lux, 219.73, 0.01), "its range window lowers it to 219.73 lux");
    assert.deepEqual(meter([point(4, 5)]).lux, 0, "beyond its range it meters nothing");

    // 3. Spot at 20 and 40 degrees off its axis, the point 2 m away along +Y.
    function spot(offAxis: number): IAutoMovieLight {
      return aimedLight({
        id: "spot",
        intensity: 1000,
        position: { x: 0, y: 2, z: 0 },
        direction: {
          x: Math.sin(offAxis * radians),
          y: -Math.cos(offAxis * radians),
          z: 0,
        },
        kind: { type: "spot", range: 0, coneAngle: 30 },
      });
    }
    assert.ok(nclose(meter([spot(20)]).lux, 250, 1e-9), "inside the cone the spot meters as a point light");
    assert.deepEqual(meter([spot(40)]).lux, 0, "outside the cone it meters nothing");

    // 4. Colour, back-facing and order.
    const amber: IAutoMovieLight = aimedLight({
      id: "amber",
      intensity: 1000,
      position: origin,
      direction: { x: 0, y: -1, z: 0 },
      color: { r: 1, g: 0.5, b: 0 },
      kind: { type: "directional" },
    });
    const under: IAutoMovieLight = aimedLight({
      id: "under",
      intensity: 5000,
      position: origin,
      direction: { x: 0, y: 1, z: 0 },
      kind: { type: "directional" },
    });
    const mixed: IAutoMovieMeterIlluminance.IResult = meter([
      amber,
      under,
      point(0, 2),
    ]);
    assert.ok(nclose(mixed.contributions[0]!.lux, 1000 * (0.2126 + 0.5 * 0.7152), 1e-9), "a coloured light meters its luma");
    assert.deepEqual(mixed.contributions.map(
        (entry: IAutoMovieMeterIlluminance.IContribution): [string, boolean] => [
          entry.light,
          entry.lux === 0,
        ],
      ), [
        ["amber", false],
        ["under", true],
        ["lamp", false],
      ], "a light behind the plane meters nothing, and the order is the lights'");
    assert.ok(nclose(mixed.lux, 1000 * (0.2126 + 0.5 * 0.7152) + 250, 1e-9), "the total is the sum of the contributions");

    // 5. Image lighting.
    const environment: IAutoMovieSceneEnvironment = {
      image: "studio",
      background: null,
      intensity: 1,
      rotationDeg: 0,
      exposure: 1,
      toneMapping: "none",
      shadows: { enabled: false, type: "pcf" },
    };
    assert.deepEqual([
        meter([sun], environment).unmetered,
        meter([sun], { ...environment, image: null }).unmetered,
        meter([sun], null).unmetered,
        meter([sun]).unmetered,
      ], [[{ source: "environmentImage", lux: null }], [], [], []], "an image is unmetered with no value; no image lists nothing");

    // 6. EV100 and refusals.
    assert.ok(nclose(
        AutoMovieEngineExposure.autoMovieIncidentEv100(100000),
        Math.log2(40000),
        1e-12,
      ) &&
        nclose(
          AutoMovieEngineExposure.autoMovieIncidentEv100(100000),
          15.288,
          1e-3,
        ), "100000 lux sets EV100 log2(40000)");
    assert.deepEqual([
        throwsError(
          (): number => AutoMovieEngineExposure.autoMovieIncidentEv100(0),
          "lux",
        ),
        throwsError(
          (): IAutoMovieMeterIlluminance.IResult =>
            AutoMovieEngineExposure.meterAutoMovieIlluminance({
              lights: [sun],
              point: origin,
              normal: { x: 0, y: 0, z: 0 },
            }),
          "normal",
        ),
      ], [true, true], "no light and no normal are refused");
  });
});
