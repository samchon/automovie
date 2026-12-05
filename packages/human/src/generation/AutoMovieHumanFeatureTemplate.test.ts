import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieHumanFeatureTemplate as Template } from "../index";

describe("Feature templates", () => {
  it("measures projections across a curved crest and along its arc", () => {
    const ridge: Template.ITemplate = Template.curve(
      [
        [-3, 0, 0],
        [0, 1, 0],
        [3, 0, 0],
      ],
      {
        name: "curved ridge",
        class: "pad",
        segment: "test surface",
        outward: [0, 0, 1],
        half: 0.5,
        height: 2,
      },
    );
    const u: number = 0.5;
    // On the first chord's normalized interval the natural cubic is
    // (3u − 3, (3u − u³) / 2). Follow its perpendicular by 0.25 mm.
    const slope: number = (3 - 3 * u ** 2) / 2;
    const speed: number = Math.hypot(3, slope);
    const reading: Template.IReading = Template.read(ridge, [
      -1.5 - (0.25 * slope) / speed,
      0.6875 + (0.25 * 3) / speed,
      0,
    ]);

    let length: number = 0;
    const steps: number = 256;
    for (let i: number = 0; i <= steps; ++i) {
      const v: number = u + ((1 - u) * i) / steps;
      const factor: number = i === 0 || i === steps ? 1 : i % 2 === 0 ? 2 : 4;
      length += factor * Math.hypot(3, (3 - 3 * v ** 2) / 2);
    }
    const fromMiddle: number = (length * (1 - u)) / (3 * steps);
    assert.ok(Math.abs(reading.x + fromMiddle) < 1e-7);
    assert.ok(Math.abs(reading.y - 0.25) < 1e-9);
    assert.ok(
      Math.abs(Template.height(ridge, reading.x, reading.y) - 27 / 32) < 1e-9,
    );
  });

  it("uses each plateau half width and refuses unequal sides on a bump", () => {
    const plateau: Template.ITemplate = {
      name: "asymmetric plateau",
      class: "pad",
      segment: "test surface",
      centre: [0, 0, 0],
      along: [1, 0, 0],
      across: [0, 1, 0],
      extent: { along: 10, across: 4 },
      sides: [4, 8],
      flat: 0.2,
      height: 1,
    };
    for (const across of [2, -4])
      assert.ok(
        Math.abs(Template.height(plateau, 0, across) - HALF_WIDTH_HEIGHT) <
          1e-12,
      );
    assert.throws(() => Template.height({ ...plateau, flat: undefined }, 0, 2));
  });

  it("blends a branch without a height step and refuses reversed join order", () => {
    const stem: Template.ITemplate = straightRidge(
      "stem",
      [
        [-20, 0, 0],
        [0, 0, 0],
        [20, 0, 0],
      ],
      3,
    );
    const branch: Template.ITemplate = {
      ...straightRidge(
        "branch",
        [
          [0, 0, 0],
          [10, 10, 0],
          [20, 20, 0],
        ],
        3,
      ),
      joins: { template: "stem", end: "start", blend: 1 },
    };
    assert.ok(
      Math.abs(Template.union([stem, branch], [0, 0, 0]) - (2 + 1 / 6)) <
        1e-12,
    );

    const starts: AutoMovieVector3Tuple[] = [
      [-19, 0, 0],
      [0, 0, 0],
    ];
    const ends: AutoMovieVector3Tuple[] = [
      [19, 0, 0],
      [19, 19, 0],
    ];
    for (const [line, start] of starts.entries()) {
      const end: AutoMovieVector3Tuple = ends[line]!;
      let previous: number = Template.union([stem, branch], start);
      for (let i: number = 1; i <= 1024; ++i) {
        const share: number = i / 1024;
        const actual: number = Template.union([stem, branch], [
          start[0] + share * (end[0] - start[0]),
          start[1] + share * (end[1] - start[1]),
          0,
        ]);
        // Sampling less than 0.038 mm apart keeps a slope of 1.3 beneath
        // 0.05 mm. A missed blend would jump by up to 1/6 mm.
        assert.ok(Math.abs(actual - previous) < 0.05);
        previous = actual;
      }
    }
    assert.throws(() => Template.union([branch, stem], [0, 0, 0]));
  });

  it("stands along the host normal instead of a fixed frame direction", () => {
    const radius: number = 20;
    const rise: number = 1.5;
    const landmarks: AutoMovieVector3Tuple[] = [
      0, Math.PI / 6, Math.PI / 2, (5 * Math.PI) / 6, Math.PI,
    ].map(
      (angle: number): AutoMovieVector3Tuple => [
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        0,
      ],
    );
    const host: Template.ITemplate = {
      ...Template.curve(landmarks, {
        name: "wrapped ridge",
        class: "pad",
        segment: "test surface",
        outward: [0, 1, 0],
        half: 3,
        height: rise,
      }),
      stands: "host",
    };
    const point: AutoMovieVector3Tuple = landmarks[1]!;
    const normal: AutoMovieVector3Tuple = [
      point[0] / radius,
      point[1] / radius,
      0,
    ];
    const hosted: number = Template.union([host], point, normal);
    const direction: AutoMovieVector3Tuple = Template.direction(host, normal);
    const hostRadius: number = Math.hypot(
      point[0] + hosted * direction[0],
      point[1] + hosted * direction[1],
    );
    assert.ok(Math.abs(hostRadius - (radius + rise)) < 1e-9);

    const frame: Template.ITemplate = { ...host, stands: "frame" };
    const framed: number = Template.union([frame], point);
    const frameDirection: AutoMovieVector3Tuple = Template.direction(frame);
    const frameRadius: number = Math.hypot(
      point[0] + framed * frameDirection[0],
      point[1] + framed * frameDirection[1],
    );
    // A fixed +Y crest projects onto the radial direction by sin(30°).
    const expected: number = Math.sqrt(radius ** 2 + radius * rise + rise ** 2);
    assert.ok(Math.abs(frameRadius - expected) < 1e-9);
    assert.ok(frameRadius < radius + rise);
    assert.throws(() => Template.direction(host));
  });

  it("reproduces linear crest heights and widths between landmarks", () => {
    const ridge: Template.ITemplate = {
      ...straightRidge(
        "varying ridge",
        [
          [-20, 0, 0],
          [0, 0, 0],
          [20, 0, 0],
        ],
        5,
      ),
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
    for (const along of [-12, 7.5]) {
      const height: number = 2 + along / 20;
      const width: number = 4 + along / 20;
      assert.ok(Math.abs(Template.height(ridge, along, 0) - height) < 1e-12);
      assert.ok(
        Math.abs(
          Template.height(ridge, along, -width / 2) - height * HALF_WIDTH_HEIGHT,
        ) < 1e-12,
      );
    }
    assert.throws(() =>
      Template.height(
        {
          ...ridge,
          varying: { heights: [1, 2], sides: ridge.varying!.sides },
        },
        0,
        0,
      ),
    );
  });
});

// At half width the quintic ramp's input is (0.5 − 0.2) / (1 − 0.2) = 3/8.
const HALF_WIDTH_HEIGHT: number = 1 - 9018 / 32768;

function straightRidge(
  name: string,
  landmarks: AutoMovieVector3Tuple[],
  half: number,
): Template.ITemplate {
  return Template.curve(landmarks, {
    name,
    class: "pad",
    segment: "test surface",
    outward: [0, 0, 1],
    half,
    height: 2,
  });
}
