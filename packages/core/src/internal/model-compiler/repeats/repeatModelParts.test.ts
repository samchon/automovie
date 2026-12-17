import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelAnchor,
  IAutoMovieModelCourseLine,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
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
});
