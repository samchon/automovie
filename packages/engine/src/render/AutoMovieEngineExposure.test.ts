import type {
  IAutoMovieCheckExposureContinuity,
  IAutoMovieColor,
  IAutoMovieLight,
  IAutoMovieMeterIlluminance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineExposure, AutoMovieEngineQuaternion } from "../index";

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
});
