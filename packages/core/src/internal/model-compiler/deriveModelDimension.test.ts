import assert from "node:assert/strict";
import type { IAutoMovieModelLaw } from "@automovie/interface";
import { describe, it } from "vitest";

import { deriveModelDimension } from "./deriveModelDimension";

/** A metric tyre: its rim in inches and two side walls of a width in mm. */
const TYRE: IAutoMovieModelLaw<"width" | "aspect" | "rim"> = {
  terms: [
    { factor: 0.0254, powers: { rim: 1 } },
    { factor: 0.002, powers: { width: 1, aspect: { power: 1, per: 100 } } },
  ],
};

describe("deriveModelDimension", () => {
  it("measures a tyre over its rim and both side walls", () => {
    // `ChTMeasyTire::GuessPassCar70Par` of Project Chrono 701a2d3ccb
    // (ChTMeasyTire.cpp) takes the radius as half the rim plus width * ratio.
    for (const [width, aspect, rim] of [
      [185, 60, 15],
      [255, 70, 17],
      [120, 70, 17],
    ] as const) {
      const radius: number =
        0.5 * rim * 0.0254 + (width / 1000) * (aspect / 100);
      const diameter: number = deriveModelDimension(TYRE, {
        width,
        aspect,
        rim,
      });
      assert.ok(Math.abs(diameter - 2 * radius) < 1e-12);
    }
  });

  it("gives no more than its most", () => {
    const span: IAutoMovieModelLaw<"length"> = {
      terms: [{ factor: 0.3, powers: { length: 1 } }, { factor: -0.05 }],
      most: 0.25,
    };
    assert.ok(Math.abs(deriveModelDimension(span, { length: 0.6 }) - 0.13) < 1e-12);
    assert.equal(deriveModelDimension(span, { length: 1.2 }), 0.25);
  });

  it("adds a term only above its threshold", () => {
    // Two flat steps, and a third above a 6 m rise.
    const flats: IAutoMovieModelLaw<"rise"> = {
      terms: [{ factor: 2 }, { factor: 1, above: { rise: 6 } }],
    };
    assert.equal(deriveModelDimension(flats, { rise: 4 }), 2);
    assert.equal(deriveModelDimension(flats, { rise: 6 }), 2);
    assert.equal(deriveModelDimension(flats, { rise: 6.5 }), 3);
    assert.throws(() => deriveModelDimension(flats, {}), /rise/);
    assert.throws(() => deriveModelDimension(flats, { rise: NaN }));
    // Below its threshold a term adds nothing, even where its power has no value.
    assert.equal(
      deriveModelDimension(
        {
          terms: [
            { factor: 1 },
            { factor: 1, powers: { size: -1 }, above: { size: 1 } },
          ],
        },
        { size: 0 },
      ),
      1,
    );
  });

  it("takes the cosine of an angle in degrees", () => {
    // How far a neck of a length reaches forward at a pitch from the forward axis.
    const forward: IAutoMovieModelLaw<"length" | "pitch"> = {
      terms: [{ factor: 1, powers: { length: 1 }, cosines: { pitch: 1 } }],
    };
    assert.equal(deriveModelDimension(forward, { length: 0.8, pitch: 0 }), 0.8);
    assert.ok(
      Math.abs(deriveModelDimension(forward, { length: 0.8, pitch: 60 }) - 0.4) <
        1e-12,
    );
    assert.ok(
      Math.abs(
        deriveModelDimension(
          { terms: [{ factor: 1, cosines: { pitch: 2 } }] },
          { pitch: 45 },
        ) - 0.5,
      ) < 1e-12,
    );
    assert.throws(() => deriveModelDimension(forward, { length: 0.8 }), /pitch/);
  });

  it("refuses a dimension it lacks and a value that is not finite", () => {
    assert.throws(
      () => deriveModelDimension(TYRE, { width: 185, aspect: 60 }),
      /rim/,
    );
    assert.throws(() =>
      deriveModelDimension(
        { terms: [{ factor: 1, powers: { size: -1 } }] },
        { size: 0 },
      ),
    );
  });
});
