import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelAnchor,
  IAutoMovieModelCourseLine,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { compileModelDeclaration } from "../compileModelDeclaration";

const POST: IAutoMovieModelElement = {
  id: "post",
  shape: {
    type: "strut",
    radius: 0.05,
    from: { part: null },
    to: { part: null, offset: { y: 1 } },
  },
};
const RAIL: IAutoMovieModelElement = {
  id: "rail",
  shape: {
    type: "strut",
    radius: 0.05,
    from: { part: "post", align: { y: "max" } },
    to: { part: "post", align: { y: "max" }, copy: "next" },
  },
};
const BOX: IAutoMovieModelElement = {
  id: "box",
  shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
};

/** Straights of 2 m beside turns of 1 m radius. */
const LAP: number = 4 + 2 * Math.PI;

/** A post at every eighth of the lap, with a rail to the next. */
const FENCE: IAutoMovieModelDeclaration = {
  name: "fence",
  dimensions: {
    family: "fence",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [POST, RAIL],
  repeats: [
    {
      parts: ["post", "rail"],
      course: { type: "oval", lap: LAP, radius: 1 },
      spacing: LAP / 8,
    },
  ],
  physics: null,
};

function compile(
  changes: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieCompiledModel {
  const result = compileModelDeclaration({ ...FENCE, ...changes });
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value.model;
}

/** Why a declaration is refused. */
function refuse(changes: Partial<IAutoMovieModelDeclaration>): string {
  const result = compileModelDeclaration({ ...FENCE, ...changes });
  assert.equal(result.success, false);
  return JSON.stringify(result.success ? [] : result.errors);
}

/** Where anchors of the finished fence lie, with the axis each shows as +Z. */
function find(
  anchors: readonly IAutoMovieModelAnchor[],
  changes: Partial<IAutoMovieModelDeclaration> = {},
): { origin: IAutoMovieVector3; ahead: IAutoMovieVector3 }[] {
  const { affordances } = compile({
    ...changes,
    sites: anchors.map((at, i) => ({ id: `site${i}`, kind: "surface", at })),
  });
  return anchors.map((_, i) => {
    const { frame } = affordances.find(({ id }) => id === `site${i}`)!;
    return {
      origin: frame.translation,
      ahead: rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }),
    };
  });
}

describe("repeatModelParts", () => {
  it("numbers the copies from 0 and lists each copy whole", () => {
    assert.deepEqual(
      compile().parts.map(({ id }) => id),
      [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [`post-${i}`, `rail-${i}`]),
    );
  });

  it("puts the copies where the first part repeated stood", () => {
    const { parts } = compile({
      parts: [BOX, POST, { ...BOX, id: "last" }, RAIL],
    });
    const ids: string[] = parts.map(({ id }) => id);
    assert.equal(ids[0], "box");
    assert.equal(ids[1], "post-0");
    assert.equal(ids.at(-1), "last");
  });

  it("starts on the -X side and runs toward +Z with the middle on the left", () => {
    const quarter: number = 2 + Math.PI;
    const posts = find(
      [0, 1, 2, 3].map((i) => ({ part: `post-${i}`, align: { y: "min" } })),
      {
        parts: [POST],
        repeats: [
          {
            parts: ["post"],
            course: { type: "oval", lap: 2 * quarter, radius: 1 },
            spacing: quarter / 2,
          },
        ],
      },
    );
    // A quarter of the lap is the straight and half of the turn after it.
    for (const [i, at] of [
      { x: -1, y: 0, z: -1 },
      { x: -Math.cos(Math.PI / 2 - 1), y: 0, z: 1 + Math.sin(Math.PI / 2 - 1) },
      { x: 1, y: 0, z: 1 },
      { x: Math.cos(Math.PI / 2 - 1), y: 0, z: -1 - Math.sin(Math.PI / 2 - 1) },
    ].entries())
      assert.ok(vclose(posts[i]!.origin, at, 1e-12), `post ${i}`);
  });

  it("joins each copy to the next, and the last to the first", () => {
    const found = find(
      [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i): IAutoMovieModelAnchor[] => [
        { part: `rail-${i}`, align: { y: "max" } },
        { part: `post-${(i + 1) % 8}`, align: { y: "max" } },
      ]),
    );
    for (let i: number = 0; i < 8; ++i)
      assert.ok(
        vclose(found[2 * i]!.origin, found[2 * i + 1]!.origin, 1e-12),
        `rail ${i}`,
      );
  });

  it("turns each copy's frame along the course", () => {
    const boxes = find(
      [0, 1, 2, 3].map((i) => ({ part: `box-${i}` })),
      {
        parts: [BOX],
        connections: [
          {
            parent: { part: null, offset: { x: 0.5, y: 1 } },
            child: { part: "box" },
          },
        ],
        repeats: [
          {
            parts: ["box"],
            course: { type: "oval", lap: 2 * Math.PI * 2, radius: 2 },
            spacing: Math.PI,
          },
        ],
      },
    );
    // Round a full circle, +X of every copy points at the middle.
    for (const [i, [x, z]] of (
      [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -1],
      ] as const
    ).entries()) {
      assert.ok(
        vclose(boxes[i]!.origin, { x: 1.5 * x, y: 1, z: 1.5 * z }, 1e-12),
      );
      assert.ok(vclose(boxes[i]!.ahead, { x: z, y: 0, z: -x }, 1e-12));
    }
  });

  it("stands a part without a connection on its copy's frame", () => {
    const [box] = find([{ part: "box-2" }], {
      parts: [BOX],
      repeats: [
        {
          parts: ["box"],
          course: { type: "oval", lap: 2 * Math.PI, radius: 1 },
          spacing: Math.PI / 2,
        },
      ],
    });
    assert.ok(vclose(box!.origin, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(box!.ahead, { x: 0, y: 0, z: -1 }, 1e-12));
  });

  it("leaves a shorter last step where the spacing does not divide the lap", () => {
    const { parts } = compile({
      parts: [POST],
      repeats: [
        {
          parts: ["post"],
          course: { type: "oval", lap: 1609.344, radius: 100 },
          spacing: 8,
        },
      ],
    });
    assert.equal(parts.length, 202);
  });

  /** Where boxes repeated along a line lie on its axis. */
  function line(
    course: Omit<IAutoMovieModelCourseLine, "type">,
    count: number,
    spacing?: number,
  ): number[] {
    return find(
      Array.from({ length: count }, (_, i) => ({ part: `box-${i}` })),
      {
        parts: [BOX],
        repeats: [
          {
            parts: ["box"],
            course: { type: "line", ...course },
            count,
            ...(spacing === undefined ? {} : { spacing }),
          },
        ],
      },
    ).map(({ origin }) => origin[course.along]);
  }

  it("centres a line of copies at a spacing as a grid of build123d", () => {
    // `test_grid_attributes`: 3 at 5 and 4 at 10 reach from -5 and from -15.
    for (const [found, expected] of [
      [line({ along: "x", align: "center" }, 3, 5), [-5, 0, 5]],
      [line({ along: "z", align: "center" }, 4, 10), [-15, -5, 5, 15]],
      [line({ along: "y", align: "min" }, 2, 4), [0, 4]],
      [line({ along: "y", align: "max" }, 2, 1), [-1, 0]],
    ] as const)
      expected.forEach((at, i) => assert.ok(nclose(found[i]!, at, 1e-12)));
  });

  it("shares a length between its ends or with half a step outside", () => {
    const between = line({ along: "x", align: "min", length: 3 }, 4);
    [0, 1, 2, 3].forEach((at, i) => assert.ok(nclose(between[i]!, at, 1e-12)));
    const around = line(
      { along: "x", align: "center", length: 4, space: "around" },
      4,
    );
    [-1.5, -0.5, 0.5, 1.5].forEach((at, i) =>
      assert.ok(nclose(around[i]!, at, 1e-12)),
    );
  });

  /** Where every box of one repeat lies, by its number. */
  function boxes(
    repeat: Omit<IAutoMovieModelRepeat, "parts">,
  ): Record<string, IAutoMovieVector3> {
    const changes = {
      parts: [BOX],
      repeats: [{ ...repeat, parts: ["box"] }],
    };
    const ids: string[] = compile(changes).parts.map(({ id }) => id);
    const found = find(
      ids.map((part) => ({ part })),
      changes,
    );
    return Object.fromEntries(ids.map((id, i) => [id, found[i]!.origin]));
  }

  /** The distances along X of boxes on a line, in their order. */
  function steps(repeat: Omit<IAutoMovieModelRepeat, "parts">): number[] {
    return Object.values(boxes(repeat)).map(({ x }) => x);
  }

  function near(found: readonly number[], expected: readonly number[]): void {
    assert.equal(found.length, expected.length);
    expected.forEach((at, i) => assert.ok(nclose(found[i]!, at, 1e-12)));
  }

  const LINE = { type: "line", along: "x", align: "min" } as const;

  it("leaves whole steps at the ends of a length shared evenly", () => {
    near(steps({ course: { ...LINE, length: 4, space: "evenly" }, count: 3 }), [
      1, 2, 3,
    ]);
  });

  it("takes the fewest steps within a longest and the most above a shortest", () => {
    // Stanchions at most 1.5 m apart: 4 m takes 4 of them and 3 m takes 3.
    const most = { most: 1.5 };
    near(steps({ course: { ...LINE, length: 4 }, spacing: most }), [
      0,
      4 / 3,
      8 / 3,
      4,
    ]);
    near(steps({ course: { ...LINE, length: 3 }, spacing: most }), [0, 1.5, 3]);
    near(
      steps({
        course: { ...LINE, length: 4, space: "around" },
        spacing: most,
      }),
      [2 / 3, 2, 10 / 3],
    );
    near(
      steps({
        course: { ...LINE, length: 4, space: "evenly" },
        spacing: most,
      }),
      [4 / 3, 8 / 3],
    );
    near(
      steps({ course: { ...LINE, length: 4 }, spacing: { least: 1.5 } }),
      [0, 2, 4],
    );
  });

  it("fits copies at a spacing into a length and aligns the row they make", () => {
    near(steps({ course: { ...LINE, length: 3.5 }, spacing: 1 }), [0, 1, 2, 3]);
    near(
      steps({
        course: { ...LINE, align: "center", length: 3.5 },
        spacing: 1,
      }),
      [-1.5, -0.5, 0.5, 1.5],
    );
  });

  it("starts a copy at every step of a length at a spacing, none on its end", () => {
    // NumPy's `arange(0, 3, 0.75)` takes ceil(3 / 0.75) = 4 values.
    near(steps({ course: { ...LINE, length: 3 }, spacing: 0.75 }), [
      0, 0.75, 1.5, 2.25, 3,
    ]);
    near(
      steps({ course: { ...LINE, length: 3, space: "start" }, spacing: 0.75 }),
      [0, 0.75, 1.5, 2.25],
    );
    near(
      steps({ course: { ...LINE, length: 3.5, space: "start" }, spacing: 1 }),
      [0, 1, 2, 3],
    );
    // The row is the length, so its middle is the length's.
    near(
      steps({
        course: { ...LINE, align: "center", length: 3, space: "start" },
        spacing: 0.75,
      }),
      [-1.5, -0.75, 0, 0.75],
    );
    assert.match(
      refuse({
        parts: [BOX],
        repeats: [
          {
            parts: ["box"],
            course: { ...LINE, length: 3, space: "around" },
            spacing: 0.75,
          },
        ],
      }),
      /share a length only by \\"start\\"/,
    );
    assert.match(
      refuse({
        parts: [BOX],
        repeats: [
          {
            parts: ["box"],
            course: { ...LINE, space: "start" },
            count: 3,
            spacing: 0.75,
          },
        ],
      }),
      /start their steps only on a length/,
    );
  });

  it("runs a flat bar at every brace over all the bars, from the first's face to the last's", () => {
    // A cell front: three bars 0.1 m apart, flat bars every 0.25 m from one
    // brace up to below the ceiling at 1 m, each from the plane of the first
    // bar's outer face to that of the last's.
    const face = (
      copy: "first" | "last",
      x: "min" | "max",
      toward: number,
    ): IAutoMovieModelAnchor => ({
      part: null,
      cast: {
        from: { part: null },
        toward: { x: toward, y: 0, z: 0 },
        stop: {
          plane: { part: "bar", copy, align: { x }, turn: { z: 90 } },
        },
      },
    });
    const changes: Partial<IAutoMovieModelDeclaration> = {
      parts: [
        {
          id: "bar",
          shape: {
            type: "strut",
            radius: 0.01,
            from: { part: null },
            to: { part: null, offset: { y: 1 } },
          },
        },
        {
          id: "flat",
          shape: {
            type: "plate",
            width: 0.03,
            thickness: 0.005,
            from: face("first", "min", -1),
            to: face("last", "max", 1),
            across: { x: 0, y: 1, z: 0 },
            // Behind the bars: the plate's +Y here is the model's +Z.
            lies: "below",
          },
        },
      ],
      repeats: [
        {
          parts: ["bar"],
          course: { ...LINE, align: "center" },
          count: 3,
          spacing: 0.1,
        },
        {
          parts: ["flat"],
          at: { part: null, offset: { y: 0.25 } },
          course: { type: "line", along: "y", align: "min", length: 0.75, space: "start" },
          spacing: 0.25,
        },
      ],
    };
    const ids: string[] = compile(changes).parts.map(({ id }) => id);
    assert.deepEqual(ids.filter((id) => id.startsWith("flat")), [
      "flat-0",
      "flat-1",
      "flat-2",
    ]);
    const ends = find(
      [0, 1, 2].flatMap((i) => [
        { part: `flat-${i}`, align: { z: "min" } } as const,
        { part: `flat-${i}`, align: { z: "max" } } as const,
      ]),
      changes,
    );
    // The plate lies on its line by its front face, its middle half its
    // thickness behind.
    [0.25, 0.5, 0.75].forEach((height, i) => {
      for (const [end, x] of [
        [ends[2 * i]!, -0.11],
        [ends[2 * i + 1]!, 0.11],
      ] as const)
        assert.ok(vclose(end.origin, { x, y: height, z: -0.0025 }, 1e-12));
    });
  });

  it("repeats a pattern of steps and numbers the copies as stated", () => {
    const keys = boxes({
      course: LINE,
      count: 7,
      spacing: 0.5,
      pattern: [2, 1, 2, 1, 1],
      numbers: [1, 4, 6, 9, 11, 13, 16],
    });
    assert.deepEqual(Object.keys(keys), [
      "box-1",
      "box-4",
      "box-6",
      "box-9",
      "box-11",
      "box-13",
      "box-16",
    ]);
    near(
      Object.values(keys).map(({ x }) => x),
      [0, 1, 1.5, 2.5, 3, 3.5, 4.5],
    );
  });

  it("turns and raises copies by equal steps up a helix", () => {
    const found = find(
      [0, 1, 2].map((i) => ({ part: `box-${i}` })),
      {
        parts: [BOX],
        connections: [
          { parent: { part: null, offset: { z: 1 } }, child: { part: "box" } },
        ],
        repeats: [
          {
            parts: ["box"],
            at: { part: null, offset: { y: 2 } },
            course: { type: "helix", angle: 90, rise: 0.5 },
            count: 3,
          },
        ],
      },
    );
    for (const [i, at] of [
      { x: 0, y: 2, z: 1 },
      { x: 1, y: 2.5, z: 0 },
      { x: 0, y: 3, z: -1 },
    ].entries())
      assert.ok(vclose(found[i]!.origin, at, 1e-12), `box ${i}`);
  });

  it("shares the line between two anchors without turning", () => {
    const post: IAutoMovieModelElement = { ...BOX, id: "post" };
    const found = find(
      [0, 1, 2].map((i) => ({ part: `box-${i}` })),
      {
        parts: [post, BOX],
        connections: [
          {
            parent: { part: null, offset: { x: 1, y: 3, z: -2 }, turn: { y: 90 } },
            child: { part: "post" },
          },
        ],
        repeats: [
          {
            parts: ["box"],
            at: { part: "post" },
            course: { type: "span", to: { part: null, offset: { x: 5 } } },
            count: 3,
          },
        ],
      },
    );
    for (const [i, at] of [
      { x: 1, y: 3, z: -2 },
      { x: 3, y: 1.5, z: -1 },
      { x: 5, y: 0, z: 0 },
    ].entries()) {
      assert.ok(vclose(found[i]!.origin, at, 1e-12), `box ${i}`);
      assert.ok(vclose(found[i]!.ahead, { x: 1, y: 0, z: 0 }, 1e-12));
    }
  });

  it("starts every step with a copy and fills the rest up to the next", () => {
    const step: number = 4 / 3;
    const window: IAutoMovieModelElement = {
      id: "window",
      shape: {
        type: "strut",
        section: { width: 0.1, depth: 0.1 },
        from: { part: "box", align: { x: "max" } },
        to: { part: null, copy: "next", offset: { x: -0.1 } },
      },
    };
    const ends = [0, 1, 2].flatMap((i): IAutoMovieModelAnchor[] => [
      { part: `window-${i}`, align: { y: "min" } },
      { part: `window-${i}`, align: { y: "max" } },
    ]);
    const by = { parts: ["box", "window"] };
    for (const [connections, repeat] of [
      [
        [],
        {
          ...by,
          course: { ...LINE, length: 4, space: "start" },
          spacing: { most: 1.5 },
        },
      ],
      [[], { ...by, course: LINE, count: 3, spacing: step }],
      [[], { ...by, course: { type: "offset", offset: { x: step } }, count: 3 }],
      [
        [
          {
            parent: { part: null, offset: { x: 4 } },
            child: { part: "far" },
          },
        ],
        {
          ...by,
          course: { type: "span", to: { part: "far" }, space: "start" },
          count: 3,
        },
      ],
    ] as const) {
      const found = find(ends, {
        parts: [BOX, window, { ...BOX, id: "far" }],
        connections,
        repeats: [repeat],
      });
      [0, 1, 2].forEach((i) => {
        near(
          [found[2 * i]!.origin.x, found[2 * i + 1]!.origin.x],
          [i * step + 0.1, (i + 1) * step - 0.1],
        );
      });
    }
  });

  it("sounds each stop of a string as high as librosa's equal temperament", () => {
    // `cqt_frequencies` from C2 lists these, and a string's pitch times its
    // sounding length stays the same.
    const pitches = [
      65.406, 69.296, 73.416, 77.782, 82.407, 87.307, 92.499, 97.999, 103.826,
      110, 116.541, 123.471, 130.813, 138.591,
    ];
    const scale: number = 0.645;
    const space = { octave: 12 } as const;
    const count: number = pitches.length;
    const last: IAutoMovieModelElement = {
      id: "last",
      shape: {
        type: "strut",
        radius: 0.001,
        from: { part: null },
        to: { part: null, copy: "next" },
      },
    };
    for (const course of [
      { ...LINE, length: scale, space },
      { type: "span", to: { part: null, offset: { x: scale } }, space },
    ] as const) {
      near(
        steps({ course, count }).map((at) => (scale - at) / scale),
        [...pitches.keys()].map((i) => 1 / 2 ** (i / 12)),
      );
      steps({ course, count }).forEach((at, i) =>
        assert.ok(nclose(((scale - at) / scale) * pitches[i]!, pitches[0]!, 1e-3)),
      );
      const [end] = find([{ part: "last-1", align: { y: "max" } }], {
        parts: [last],
        repeats: [{ parts: ["last"], course, count: 2 }],
      });
      assert.ok(nclose(end!.origin.x, scale * (1 - 2 ** (-2 / 12)), 1e-12));
    }
  });

  it("numbers two leaves of every bay in turn", () => {
    const bay = { course: LINE, count: 3, spacing: 1, separator: "", step: 2 };
    const { parts } = compile({
      parts: [BOX, { ...BOX, id: "leaf" }],
      repeats: [
        { ...bay, parts: ["box"] },
        { ...bay, parts: ["leaf"], first: 1 },
      ],
    });
    assert.deepEqual(
      parts.map(({ id }) => id),
      ["box0", "box2", "box4", "leaf1", "leaf3", "leaf5"],
    );
  });

  it("measures a board between its outer strings at every fret", () => {
    // Strings 40 mm apart at the nut and 60 mm at the bridge lie as far apart as
    // their share of the way between.
    const scale: number = 0.6;
    const [nut, saddle] = [0.04, 0.06];
    const cross = (side: 1 | -1): IAutoMovieModelAnchor => ({
      part: null,
      cast: {
        from: { part: "nut", offset: { z: (side * nut) / 2 } },
        toward: {
          to: { part: "nut", offset: { x: scale, z: (side * saddle) / 2 } },
        },
        stop: {
          plane: {
            part: null,
            spread: { index: 1, count: 3, to: { part: null, copy: "next" } },
            turn: { z: -90 },
          },
        },
      },
    });
    const { affordances } = compile({
      parts: [{ ...BOX, id: "nut" }],
      repeats: [
        {
          at: { part: "nut" },
          course: { ...LINE, length: scale, space: { octave: 12 } },
          count: 12,
          first: 1,
          sites: [
            {
              id: "fret",
              kind: "bar",
              at: {
                part: null,
                spread: { index: 1, count: 3, to: { part: null, copy: "next" } },
              },
              length: { between: [cross(1), cross(-1)] },
            },
          ],
        },
      ],
    });
    assert.equal(affordances.length, 12);
    for (const { frame, length } of affordances)
      assert.ok(
        nclose(
          length!,
          nut + ((saddle - nut) * frame.translation.x) / scale,
          1e-12,
        ),
      );
  });

  it("lies where the steps that MuJoCo's replicate adds up lead", () => {
    const step = { x: 3, y: 0.1, z: 0 };
    const found = Object.values(
      boxes({
        at: { part: null, offset: { z: 2 } },
        course: { type: "offset", offset: step },
        count: 101,
      }),
    );
    const at = { x: 0, y: 0, z: 2 };
    for (const place of found) {
      assert.ok(vclose(place, at, 1e-11));
      at.x += step.x;
      at.y += step.y;
    }
  });

  it("parts a copy's number from its name by the stated separator", () => {
    const rail: IAutoMovieModelElement = {
      ...RAIL,
      shape: {
        type: "strut",
        radius: 0.05,
        from: { part: "post", copy: "first" },
        to: { part: "post", copy: "last", align: { y: "max" } },
      },
    };
    const repeat = {
      parts: ["post"],
      course: LINE,
      count: 3,
      spacing: 1,
      first: 1,
      separator: "",
    };
    assert.deepEqual(
      compile({ parts: [POST, rail], repeats: [repeat] }).parts.map(
        ({ id }) => id,
      ),
      ["post1", "post2", "post3", "rail"],
    );
    const posts = [{ ...repeat, tail: "Post" }];
    assert.deepEqual(
      compile({ parts: [POST, rail], repeats: posts }).parts.map(
        ({ id }) => id,
      ),
      ["post1Post", "post2Post", "post3Post", "rail"],
    );
    const [next] = find([{ part: "rail0", align: { y: "max" } }], {
      repeats: [{ ...FENCE.repeats![0]!, separator: "" }],
    });
    const [post] = find([{ part: "post1", align: { y: "max" } }], {
      repeats: [{ ...FENCE.repeats![0]!, separator: "" }],
    });
    assert.ok(vclose(next!.origin, post!.origin, 1e-12));
  });

  it("names the joints and sites of each copy with what follows its number", () => {
    const { affordances } = compile({
      parts: [BOX],
      repeats: [
        {
          parts: ["box"],
          course: LINE,
          count: 2,
          spacing: 1,
          tail: "-left",
          contactTail: "-left",
          joints: [
            {
              id: "lip-",
              kind: "hinge",
              at: { part: "box" },
              travel: 90,
              carries: ["box"],
              rides: null,
            },
          ],
          sites: [
            { id: "pull-", kind: "hook", at: { contact: "lip-", part: null } },
          ],
        },
      ],
    });
    assert.deepEqual(
      affordances.map(({ id, frame }) => [id, frame.translation]),
      ["lip", "pull"].flatMap((name) =>
        [0, 1].map((i) => [
          `${name}-${i}-left`,
          find([{ part: `box-${i}` }], {
            parts: [BOX],
            repeats: [{ parts: ["box"], course: LINE, count: 2, spacing: 1 }],
          })[0]!.origin,
        ]),
      ),
    );
  });

  it("climbs a stair of any number of steps from one floor", () => {
    const riser: number = 0.17;
    const tread: number = 0.28;
    for (const count of [1, 4]) {
      const middle = { part: null, offset: { y: riser, z: tread / 2 } } as const;
      const changes: Partial<IAutoMovieModelDeclaration> = {
        parts: [
          {
            id: "step",
            shape: {
              type: "strut",
              section: { width: 1, depth: tread },
              from: {
                part: null,
                cast: {
                  from: middle,
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null, copy: "base" } },
                },
              },
              to: middle,
            },
          },
          BOX,
        ],
        connections: [
          {
            parent: {
              part: "step",
              copy: "last",
              align: { y: "min", z: "max" },
            },
            child: { part: "box", align: { y: "min", z: "min" } },
          },
        ],
        repeats: [
          {
            parts: ["step"],
            first: 1,
            course: { type: "offset", offset: { y: riser, z: tread } },
            count,
          },
        ],
      };
      const found = find(
        [
          ...Array.from({ length: count }, (_, i): IAutoMovieModelAnchor[] => [
            { part: `step-${i + 1}`, align: { y: "min", z: "min" } },
            { part: `step-${i + 1}`, align: { y: "max", z: "max" } },
          ]).flat(),
          { part: "box", align: { y: "min", z: "min" } },
        ],
        changes,
      );
      for (let i: number = 0; i < count; ++i) {
        assert.ok(
          vclose(found[2 * i]!.origin, { x: 0, y: 0, z: i * tread }, 1e-12),
        );
        const top = { x: 0, y: (i + 1) * riser, z: (i + 1) * tread };
        assert.ok(vclose(found[2 * i + 1]!.origin, top, 1e-12));
      }
      assert.ok(
        vclose(found.at(-1)!.origin, { x: 0, y: 0, z: count * tread }, 1e-12),
      );
    }
  });

  it("gives a copy the same share of two lines", () => {
    const cord: IAutoMovieModelElement = {
      id: "cord",
      shape: {
        type: "strut",
        radius: 0.01,
        from: { part: null },
        to: {
          part: "box",
          spread: { index: "copy", to: { part: "box", offset: { y: 4 } } },
        },
      },
    };
    const found = find(
      [0, 1, 2].flatMap((i): IAutoMovieModelAnchor[] => [
        { part: `cord-${i}`, align: { y: "min" } },
        { part: `cord-${i}`, align: { y: "max" } },
      ]),
      {
        parts: [BOX, cord],
        repeats: [
          {
            parts: ["cord"],
            at: { part: null, offset: { z: 3 } },
            course: { type: "span", to: { part: null, offset: { y: 1, z: 3 } } },
            count: 3,
          },
        ],
      },
    );
    [0, 0.5, 1].forEach((share, i) => {
      const [from, to] = [found[2 * i]!.origin, found[2 * i + 1]!.origin];
      assert.ok(vclose(from, { x: 0, y: share, z: 3 }, 1e-12));
      assert.ok(vclose(to, { x: 0, y: 4 * share, z: 0 }, 1e-12));
    });
    const stray: IAutoMovieModelElement = { ...cord, id: "stray" };
    assert.match(refuse({ parts: [BOX, stray], repeats: [] }), /repeated part/);
  });

  it("gives every copy joints and sites of its own", () => {
    const { affordances, parts } = compile({
      parts: [BOX, { ...BOX, id: "rib" }],
      repeats: [
        {
          parts: ["rib"],
          at: { part: "box" },
          course: { type: "circle" },
          count: 4,
          joints: [
            {
              id: "hinge",
              kind: "hinge",
              at: { part: null, offset: { z: 0.5 } },
              travel: 90,
              carries: ["rib"],
              rides: null,
            },
          ],
          sites: [
            {
              id: "tip",
              kind: "hook",
              at: { part: null, contact: "hinge", offset: { z: 1 } },
              rides: "hinge",
            },
          ],
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { z: 1 } },
          child: { part: "rib" },
        },
      ],
    });
    assert.deepEqual(
      parts.map(({ id }) => id),
      ["box", "rib-0", "rib-1", "rib-2", "rib-3"],
    );
    assert.equal(affordances.length, 8);
    for (let i: number = 0; i < 4; ++i) {
      const out = { x: Math.sin((i * Math.PI) / 2), z: Math.cos((i * Math.PI) / 2) };
      const hinge = affordances.find(({ id }) => id === `hinge${i}`)!;
      const tip = affordances.find(({ id }) => id === `tip${i}`)!;
      assert.deepEqual(hinge.parts, [`rib-${i}`]);
      assert.equal(tip.rides, `hinge${i}`);
      for (const [{ frame }, far] of [
        [hinge, 0.5],
        [tip, 1.5],
      ] as const)
        assert.ok(
          vclose(
            frame.translation,
            { x: far * out.x, y: 0, z: far * out.z },
            1e-12,
          ),
        );
    }
  });

  it("places and turns a copy's site together round a raised circle", () => {
    // Grab bars stand 1.4 m out on a deck whose top lies at 0.2 m. Each site
    // is held 0.7 m above it, its line upright and its contact facing out, and
    // the third axis follows round the circle.
    const outward = {
      out: { x: 0, y: 0, z: 1 },
      along: { x: 0, y: 1, z: 0 },
    } as const;
    for (const turn of [undefined, { y: 90 }]) {
      const { affordances, parts } = compile({
        parts: [
          {
            id: "deck",
            shape: { type: "cylinder", radius: 1.5, height: 0.03 },
          },
          {
            id: "bar",
            shape: {
              type: "strut",
              radius: 0.02,
              from: { part: null, offset: { z: 1.4 } },
              to: { part: null, offset: { y: 0.7, z: 1.4 } },
            },
          },
        ],
        connections: [
          {
            parent: { part: null, offset: { y: 0.2 } },
            child: { part: "deck", align: { y: "max" } },
          },
        ],
        repeats: [
          {
            parts: ["bar"],
            separator: "",
            tail: "Post",
            at: {
              part: "deck",
              align: { y: "max" },
              ...(turn === undefined ? {} : { turn }),
            },
            course: { type: "circle" },
            count: 4,
            sites: [
              {
                id: "bar",
                kind: "handle",
                at: {
                  part: null,
                  offset: { y: 0.7, z: 1.4 },
                  facing: outward,
                },
              },
              {
                id: "held",
                kind: "handle",
                at: { part: "bar", align: { y: "max" } },
              },
            ],
          },
        ],
      });
      assert.deepEqual(
        parts.map(({ id }) => id),
        ["deck", "bar0Post", "bar1Post", "bar2Post", "bar3Post"],
      );
      const first: number = turn === undefined ? 0 : 1;
      for (let i: number = 0; i < 4; ++i) {
        const out: IAutoMovieVector3 = [
          { x: 0, y: 0, z: 1 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 0, z: -1 },
          { x: -1, y: 0, z: 0 },
        ][(first + i) % 4]!;
        const place = { x: 1.4 * out.x, y: 0.9, z: 1.4 * out.z };
        for (const id of [`bar${i}`, `held${i}`])
          assert.ok(
            vclose(
              affordances.find((site) => site.id === id)!.frame.translation,
              place,
              1e-12,
            ),
            id,
          );
        const { rotation } = affordances.find(({ id }) => id === `bar${i}`)!
          .frame;
        for (const [axis, toward] of [
          [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
          [{ x: 0, y: 1, z: 0 }, out],
          [{ x: 0, y: 0, z: 1 }, { x: out.z, y: 0, z: -out.x }],
        ] as const)
          assert.ok(vclose(rotateVector(rotation, axis), toward, 1e-12));
      }
    }
  });

  it("repeats sites alone", () => {
    const { affordances } = compile({
      parts: [BOX],
      repeats: [
        {
          course: { type: "helix", angle: 180, rise: 1 },
          count: 2,
          sites: [
            { id: "seat", kind: "seat", at: { part: null, offset: { x: 1 } } },
          ],
        },
      ],
    });
    for (const [i, at] of [
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 1, z: 0 },
    ].entries())
      assert.ok(
        vclose(
          affordances.find(({ id }) => id === `seat${i}`)!.frame.translation,
          at,
          1e-12,
        ),
      );
  });

  it("reaches the first and last copies from outside the repeat", () => {
    const [from, to] = find(
      [
        { part: "bar", align: { y: "min" } },
        { part: "bar", align: { y: "max" } },
      ],
      {
        parts: [
          BOX,
          {
            id: "bar",
            shape: {
              type: "strut",
              radius: 0.01,
              from: { part: "box", copy: "first" },
              to: { part: "box", copy: "last" },
            },
          },
        ],
        repeats: [
          {
            parts: ["box"],
            course: LINE,
            count: 5,
            spacing: 1,
            first: 3,
          },
        ],
      },
    );
    assert.ok(vclose(from!.origin, { x: 0, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(to!.origin, { x: 4, y: 0, z: 0 }, 1e-12));
    const last: IAutoMovieModelElement = {
      id: "rail",
      shape: {
        type: "strut",
        radius: 0.05,
        from: { part: null },
        to: { part: "post", copy: "last" },
      },
    };
    assert.match(refuse({ parts: [POST, last], repeats: [] }), /no last copy/);
  });

  it("turns copies round the frame it is given by equal shares", () => {
    for (const clockwise of [undefined, true]) {
      const ribs = find(
        [1, 2, 3].map((i) => ({ part: `rib-${i}` })),
        {
          parts: [BOX, { ...BOX, id: "rib" }],
          connections: [
            {
              parent: { part: null, offset: { x: 2 } },
              child: { part: "box" },
            },
            {
              parent: { part: null, offset: { z: 0.5 } },
              child: { part: "rib" },
            },
          ],
          repeats: [
            {
              parts: ["rib"],
              at: { part: "box", align: { y: "max" } },
              course: {
                type: "circle",
                ...(clockwise === undefined ? {} : { clockwise }),
              },
              count: 3,
              first: 1,
            },
          ],
        },
      );
      ribs.forEach(({ origin, ahead }, i) => {
        const angle: number = ((clockwise ? -1 : 1) * 2 * Math.PI * i) / 3;
        const out: IAutoMovieVector3 = {
          x: Math.sin(angle),
          y: 0,
          z: Math.cos(angle),
        };
        assert.ok(vclose(ahead, out, 1e-12));
        assert.ok(
          vclose(
            origin,
            { x: 2 + 0.5 * out.x, y: 0.1, z: 0.5 * out.z },
            1e-12,
          ),
        );
      });
    }
  });

  it("refuses steps its course does not take", () => {
    const parts = ["box"];
    const course = { type: "line", along: "x", align: "min" } as const;
    for (const repeat of [
      { parts, course: { type: "circle" } },
      { parts, course: { type: "circle" }, count: 0 },
      { parts, course: { type: "circle" }, count: 2.5 },
      { parts, course: { type: "circle" }, count: 4, spacing: 1 },
      { parts, course, count: 4 },
      { parts, course, spacing: 1 },
      { parts, course, count: 4, spacing: -1 },
      { parts, course: { ...course, length: 1 }, count: 4, spacing: 1 },
      { parts, course: { ...course, length: 1 }, count: 1 },
      { parts, course: { ...course, space: "around" }, count: 4, spacing: 1 },
      { parts, course, count: 4, spacing: 1, first: -1 },
      { parts, course, count: 4, spacing: 1, pattern: [] },
      { parts, course, count: 4, spacing: 1, pattern: [1, 0] },
      { parts, course: { ...course, length: 1 }, count: 4, pattern: [1] },
      { parts, course: { ...course, length: 1 }, spacing: 1, pattern: [1] },
      { parts, course: { ...course, length: 1 }, count: 4, spacing: { most: 1 } },
      { parts, course: { ...course, length: 1 }, spacing: { least: 0 } },
      { parts, course, spacing: { most: 1 } },
      { parts, course, count: 2, spacing: 1, numbers: [1, 2, 3] },
      { parts, course, count: 2, spacing: 1, numbers: [1, 1] },
      { parts, course, count: 2, spacing: 1, first: 1, numbers: [1, 2] },
      { parts, course, count: 2, spacing: 1, step: 2, numbers: [1, 2] },
      { parts, course, count: 2, spacing: 1, step: 0 },
      { parts, course: { type: "circle" }, count: 4, pattern: [1] },
      { parts, course: { type: "helix", angle: NaN, rise: 1 }, count: 4 },
      { parts, course: { type: "helix", angle: 1, rise: 1 } },
      { parts, course: { type: "span", to: { part: null } } },
      { parts, course: { ...LINE, length: 1, space: { octave: 0 } }, count: 4 },
      {
        parts,
        course: { ...LINE, length: 1, space: { octave: 12 } },
        spacing: { most: 1 },
      },
      { parts, course: { type: "offset", offset: { x: 1 } } },
      { parts, course: { type: "offset", offset: { x: NaN } }, count: 4 },
      { course, count: 4, spacing: 1 },
    ] as const)
      refuse({ parts: [BOX], repeats: [repeat] });
  });

  it("has no next copy at the end of a line", () => {
    assert.match(
      refuse({
        repeats: [
          {
            parts: ["post", "rail"],
            course: { type: "line", along: "x", align: "min" },
            count: 3,
            spacing: 2,
          },
        ],
      }),
      /no next one/,
    );
    const last: IAutoMovieModelElement = {
      ...POST,
      shape: {
        type: "strut",
        radius: 0.05,
        from: { part: null },
        to: { part: null, copy: "next" },
      },
    };
    assert.match(
      refuse({
        parts: [last],
        repeats: [{ parts: ["post"], course: { ...LINE, length: 2 }, count: 3 }],
      }),
      /no next frame/,
    );
  });

  it("weighs every copy alike", () => {
    const { masses, properties } = compile({
      parts: [POST],
      repeats: [{ ...FENCE.repeats![0]!, parts: ["post"] }],
      physics: { mass: 16, material: "wood" },
    });
    assert.ok(nclose(properties!.mass, 16, 1e-12));
    for (let i: number = 0; i < 8; ++i)
      assert.ok(nclose(masses[`post-${i}`]!, 2, 1e-12), `post ${i}`);
  });

  it("weighs a model by its copies and divides that over all its parts", () => {
    const parts = [POST, BOX];
    const repeats = [{ ...FENCE.repeats![0]!, parts: ["post"] }];
    const by = compile({
      parts,
      repeats: [{ ...repeats[0]!, mass: 2 }],
      physics: { material: "wood" },
    });
    const whole = compile({
      parts,
      repeats,
      physics: { mass: 16, material: "wood" },
    });
    assert.deepEqual(by.masses, whole.masses);
    assert.deepEqual(by.properties, whole.properties);
    for (const physics of [
      null,
      { mass: 16, material: "wood" },
      { density: 500, material: "wood" },
    ] as const)
      refuse({ parts, repeats: [{ ...repeats[0]!, mass: 2 }], physics });
    for (const mass of [-1, NaN])
      refuse({
        parts,
        repeats: [{ ...repeats[0]!, mass }],
        physics: { material: "wood" },
      });
  });

  it("refuses a course, spacing or group that repeats nothing", () => {
    const [repeat] = FENCE.repeats!;
    const course = { type: "oval", lap: LAP, radius: 1 } as const;
    for (const changed of [
      { ...repeat!, spacing: 0 },
      { ...repeat!, spacing: NaN },
      { ...repeat!, spacing: LAP / 20_000 },
      { ...repeat!, course: { ...course, radius: 0 } },
      { ...repeat!, course: { ...course, lap: 6 } },
      { ...repeat!, parts: [] },
      { ...repeat!, parts: ["post", "gate"] },
    ])
      refuse({ repeats: [changed] });
    refuse({ repeats: [repeat!, repeat!] });
  });

  it("refuses the next copy of what is not repeated with it", () => {
    assert.match(
      refuse({ repeats: [{ ...FENCE.repeats![0]!, parts: ["rail"] }] }),
      /not repeated with it/,
    );
    assert.match(refuse({ repeats: [] }), /next copy/);
  });

  it("refuses a name a copy already took", () => {
    assert.match(
      refuse({ parts: [POST, RAIL, { ...BOX, id: "post-3" }] }),
      /two entries are named/,
    );
  });

  it("keeps a cover clear of every copy its declared id names", () => {
    const deck: IAutoMovieModelElement = {
      id: "deck",
      shape: { type: "box", width: 1, height: 0.1, depth: 2 },
    };
    const rail: IAutoMovieModelElement = {
      id: "rail",
      shape: {
        type: "strut",
        radius: 0.05,
        from: { part: null, offset: { y: 0.1, z: -1 } },
        to: { part: null, offset: { y: 0.1, z: 1 } },
      },
    };
    const deckOf = (clear: string[]): IAutoMovieCompiledModel =>
      compile({
        parts: [deck, rail],
        repeats: [
          {
            parts: ["rail"],
            at: { part: "deck" },
            course: { type: "line", along: "x", align: "center", length: 0.8 },
            count: 2,
          },
        ],
        sites: [
          {
            id: "top",
            kind: "surface",
            at: { part: "deck", align: { y: "max" } },
            cover: { clear },
          },
        ],
      });
    const whole: IAutoMovieCompiledModel = deckOf(["rail"]);
    assert.deepEqual(whole, deckOf(["rail-0", "rail-1"]));
    const top = whole.affordances.find(({ id }) => id === "top")!;
    assert.ok(nclose(top.width!, 0.7, 1e-9));
    assert.ok(nclose(top.depth!, 2, 1e-9));
    assert.ok(nclose(deckOf([]).affordances[0]!.width!, 1, 1e-9));
  });
});
