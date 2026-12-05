import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateCurve } from "./humanFeatureTemplateCurve";
import { humanFeatureTemplateRead } from "./humanFeatureTemplateRead";

describe("humanFeatureTemplateRead", () => {
  test("projects a point on a straight template's along and across directions", () => {
    const template: AutoMovieHumanFeatureTemplate.ITemplate = {
      name: "pad",
      class: "pad",
      segment: "test surface",
      centre: [1, 1, 1],
      along: [0, 1, 0],
      across: [0, 0, 1],
      extent: { along: 4, across: 2 },
      height: 1,
    };
    assert.deepEqual(humanFeatureTemplateRead(template, [7, 4, -1]), { x: 3, y: -2 });
  });

  test("reads a ridge by arc length from its middle and offset across its line", () => {
    const ridge: AutoMovieHumanFeatureTemplate.ITemplate = straight();
    // The line is x = u - 30; the frame normal is +Z and across is +Z x +X = +Y.
    const inside: AutoMovieHumanFeatureTemplate.IReading = humanFeatureTemplateRead(ridge, [12, 3, 5]);
    assert.ok(Math.abs(inside.x - 12) < 1e-9);
    assert.ok(Math.abs(inside.y - 3) < 1e-12);
    // Past an end the line continues along its end tangent.
    const past: AutoMovieHumanFeatureTemplate.IReading = humanFeatureTemplateRead(ridge, [35, -1, 0]);
    assert.ok(Math.abs(past.x - 35) < 1e-9);
    assert.ok(Math.abs(past.y + 1) < 1e-12);
  });

  test("measures a curved crest's arc and its perpendicular offset", () => {
    const ridge: AutoMovieHumanFeatureTemplate.ITemplate = humanFeatureTemplateCurve(
      [
        [-3, 0, 0],
        [0, 1, 0],
        [3, 0, 0],
      ],
      { name: "curved ridge", class: "pad", segment: "test surface", outward: [0, 0, 1], half: 0.5, height: 2 },
    );
    // On the first chord's normalized interval the natural cubic is (3u - 3, (3u - u^3) / 2). Follow its perpendicular by 0.25 mm.
    const u: number = 0.5;
    const slope: number = (3 - 3 * u ** 2) / 2;
    const speed: number = Math.hypot(3, slope);
    const reading: AutoMovieHumanFeatureTemplate.IReading = humanFeatureTemplateRead(ridge, [
      -1.5 - (0.25 * slope) / speed,
      0.6875 + (0.25 * 3) / speed,
      0,
    ]);
    // Simpson's rule on the closed-form speed from u to the middle.
    let length: number = 0;
    const steps: number = 256;
    for (let i: number = 0; i <= steps; ++i) {
      const v: number = u + ((1 - u) * i) / steps;
      const factor: number = i === 0 || i === steps ? 1 : i % 2 === 0 ? 2 : 4;
      length += factor * Math.hypot(3, (3 - 3 * v ** 2) / 2);
    }
    assert.ok(Math.abs(reading.x + (length * (1 - u)) / (3 * steps)) < 1e-7);
    assert.ok(Math.abs(reading.y - 0.25) < 1e-9);
  });

  test("refuses a host normal along the centre line", () => {
    assert.throws(
      () => humanFeatureTemplateRead({ ...straight(), stands: "host" }, [0, 0, 0], [1, 0, 0]),
      /stands along its centre line/,
    );
  });
});

function straight(): AutoMovieHumanFeatureTemplate.ITemplate {
  return humanFeatureTemplateCurve(
    [
      [-30, 0, 0],
      [0, 0, 0],
      [30, 0, 0],
    ],
    { name: "ridge", class: "pad", segment: "test surface", outward: [0, 0, 1], half: 3, height: 2 },
  );
}
