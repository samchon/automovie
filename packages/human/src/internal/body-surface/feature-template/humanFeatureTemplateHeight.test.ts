import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateHeight } from "./humanFeatureTemplateHeight";

describe("humanFeatureTemplateHeight", () => {
  test("follows (1 - r^2)^3 over a bump's elliptic footprint and is zero outside it", () => {
    const bump: AutoMovieHumanFeatureTemplate.ITemplate = template({
      extent: { along: 10, across: 4 },
      height: 2,
    });
    // r = hypot(x / a, y / b).
    for (const [x, y] of [
      [0, 0],
      [5, 0],
      [0, -2],
      [6, 2.4],
    ] as const) {
      const r: number = Math.hypot(x / 10, y / 4);
      assert.ok(Math.abs(humanFeatureTemplateHeight(bump, x, y) - 2 * (1 - r * r) ** 3) < 1e-15);
    }
    assert.equal(humanFeatureTemplateHeight(bump, 10, 0), 0);
    assert.equal(humanFeatureTemplateHeight(bump, 8, 4), 0);
  });

  test("holds a squared footprint's plateau and ramps out by the quintic share", () => {
    const pad: AutoMovieHumanFeatureTemplate.ITemplate = template({
      extent: { along: 10, across: 10 },
      height: 3,
      squareness: 4,
      flat: 0.5,
    });
    // (0.4^4 + 0.4^4)^(1/4) = 0.4 * 2^(1/4) < 0.5: on the plateau.
    assert.equal(humanFeatureTemplateHeight(pad, 4, 4), 3);
    // r = 0.75 on the axis: the ramp's input is (0.75 - 0.5) / 0.5 = 1/2, and the quintic share there is 1/2.
    assert.ok(Math.abs(humanFeatureTemplateHeight(pad, 7.5, 0) - 1.5) < 1e-15);
  });

  test("uses each side's own half width", () => {
    const plateau: AutoMovieHumanFeatureTemplate.ITemplate = template({
      extent: { along: 10, across: 4 },
      sides: [4, 8],
      flat: 0.2,
      height: 1,
    });
    // At half width the ramp's input is (0.5 - 0.2) / 0.8 = 3/8; 1 - Q(3/8) = 1 - 9018/32768.
    for (const across of [2, -4])
      assert.ok(Math.abs(humanFeatureTemplateHeight(plateau, 0, across) - HALF_WIDTH_HEIGHT) < 1e-15);
  });

  test("ramps a ridge out over its half width past each end, and not past the joined end", () => {
    const ridge: AutoMovieHumanFeatureTemplate.ITemplate = straightRidge(3);
    // The line is 60 mm, so a = 30; the ramp starts at a - b = 27.
    assert.equal(humanFeatureTemplateHeight(ridge, 27, 0), 2);
    assert.ok(Math.abs(humanFeatureTemplateHeight(ridge, -28.5, 0) - 1) < 1e-15);
    assert.equal(humanFeatureTemplateHeight(ridge, 30, 0), 0);
    // Across: 2 (1 - (1.5 / 3)^2)^3.
    assert.ok(Math.abs(humanFeatureTemplateHeight(ridge, 0, 1.5) - 2 * 0.75 ** 3) < 1e-15);
    const joined: AutoMovieHumanFeatureTemplate.ITemplate = {
      ...ridge,
      joins: { template: "stem", end: "start", blend: 1 },
    };
    assert.equal(humanFeatureTemplateHeight(joined, -30, 0), 2);
    assert.ok(Math.abs(humanFeatureTemplateHeight(joined, 28.5, 0) - 1) < 1e-15);
  });

  test("reproduces linear heights and widths between a varying ridge's landmarks", () => {
    const ridge: AutoMovieHumanFeatureTemplate.ITemplate = {
      ...straightRidge(5, [
        [-20, 0, 0],
        [0, 0, 0],
        [20, 0, 0],
      ]),
      flat: 0.2,
      varying: {
        heights: [1, 2, 3],
        sides: [
          [3, 3],
          [4, 4],
          [5, 5],
        ],
      },
    };
    // A natural spline reproduces linear data, so height = 2 + x / 20 and width = 4 + x / 20.
    for (const along of [-12, 7.5]) {
      const height: number = 2 + along / 20;
      const width: number = 4 + along / 20;
      assert.ok(Math.abs(humanFeatureTemplateHeight(ridge, along, 0) - height) < 1e-12);
      assert.ok(Math.abs(humanFeatureTemplateHeight(ridge, along, -width / 2) - height * HALF_WIDTH_HEIGHT) < 1e-12);
    }
  });

  test("refuses a template its admission rejects", () => {
    assert.throws(
      () => humanFeatureTemplateHeight(template({ extent: { along: 10, across: 4 }, sides: [4, 8], height: 1 }), 0, 0),
      /unequal sides/,
    );
    assert.throws(
      () =>
        humanFeatureTemplateHeight(
          {
            ...straightRidge(5, [
              [-20, 0, 0],
              [0, 0, 0],
              [20, 0, 0],
            ]),
            varying: { heights: [1, 2], sides: [[3, 3], [4, 4], [5, 5]] },
          },
          0,
          0,
        ),
      /one height and one pair of sides a landmark/,
    );
  });
});

const HALF_WIDTH_HEIGHT: number = 1 - 9018 / 32768;

function template(
  part: Pick<AutoMovieHumanFeatureTemplate.ITemplate, "extent" | "height"> &
    Partial<AutoMovieHumanFeatureTemplate.ITemplate>,
): AutoMovieHumanFeatureTemplate.ITemplate {
  return {
    name: "bump",
    class: "pad",
    segment: "test surface",
    centre: [0, 0, 0],
    along: [1, 0, 0],
    across: [0, 1, 0],
    ...part,
  };
}

function straightRidge(
  half: number,
  through: [number, number, number][] = [
    [-30, 0, 0],
    [0, 0, 0],
    [30, 0, 0],
  ],
): AutoMovieHumanFeatureTemplate.ITemplate {
  const end: number = through.at(-1)![0];
  return template({
    name: "ridge",
    extent: { along: end, across: half },
    height: 2,
    through,
  });
}
