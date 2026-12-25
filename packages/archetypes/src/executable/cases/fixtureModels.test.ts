import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { BREACHING } from "./internal/BREACHING";
import { WALL_INPUTS } from "./internal/WALL_INPUTS";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const INCH: number = AutoMovieArchetypeUnits.INCH;
// A millimetre, the tolerance of a placed contact.
const MM: number = 1e-3;


const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = MM,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

const obstacleCompiler = new AutoMovieCompiler();
afterAll(() => obstacleCompiler.close());

describe("a wall", (): void => {
  function build(params: AutoMovieArchetypeWall.IParams) {
    const publication = requireArchetypeFixture(
      obstacleCompiler.model.compile(AutoMovieArchetypeWall.create(params)),
    );
    const reader = requireArchetypeFixture(obstacleCompiler.model.prepare(publication, {
      tables: ["extent", "broken", "direction"], sites: ["face"],
    }));
    return { reader, model: publication.model };
  }

  const momentum = { x: 0, y: 0, z: -400 };

  function impact(wall: ReturnType<typeof build>, energy: number) {
    return requireArchetypeFixture(wall.reader.read({
      type: "broken", hit: { energy, momentum }, state: {},
    })).split;
  }

  function rectangle(wall: ReturnType<typeof build>, id: string) {
    const extent = (axis: "x" | "y" | "z") => requireArchetypeFixture(
      wall.reader.read({
        type: "extent", parts: [id], state: {}, along: { x: 0, y: 0, z: 0, [axis]: 1 },
      }),
    );
    const { min: left, max: right } = extent("x");
    const { min: low, max: high } = extent("y");
    const { min: back, max: front } = extent("z");
    return { left, right, low, high, depth: front - back };
  }

  test("faces +Z half a thickness out, halfway up", (): void => {
    for (const height of [0.8, 1]) {
      const wall = build({ ...WALL_INPUTS.low, height });
      const face = wall.model.affordances.find(({ id }) => id === "face")!;
      assert.equal(face.width, 2);
      assert.equal(face.depth, height);
      assert.deepEqual(face.frame.translation, {
        x: 0,
        y: height / 2,
        z: 0.15,
      });
      near(
        requireArchetypeFixture(wall.reader.read({
          type: "direction", state: {}, from: { site: "face", axis: "y" },
        })).unit.z,
        1,
        "face normal",
        1e-12,
      );
    }
  });

  test("lays a breaking wall in half-bond courses that tile its face", (): void => {
    const wall = build(BREACHING);
    const { length, height, thickness } = BREACHING;
    const faces = wall.model.parts.map(({ id }) => rectangle(wall, id));
    for (const box of faces) {
      assert.ok(box.left >= -length / 2 - 1e-12);
      assert.ok(box.right <= length / 2 + 1e-12);
      assert.ok(box.low >= -1e-12 && box.high <= height + 1e-12);
      near(box.depth, thickness, "block depth", 1e-12);
    }
    near(
      faces.reduce(
        (sum, box): number =>
          sum + (box.right - box.left) * (box.high - box.low),
        0,
      ),
      length * height,
      "tiled area",
      1e-9,
    );
    faces.forEach((a, i): void =>
      faces.slice(i + 1).forEach((b): void => {
        const across: number =
          Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const up: number = Math.min(a.high, b.high) - Math.max(a.low, b.low);
        assert.ok(across <= 1e-12 || up <= 1e-12, "parts overlap");
      }),
    );
  });

  test("breaks each breached block off as its own fragment at its calibrated energy", (): void => {
    const wall = build(BREACHING);
    assert.equal(
      impact(wall, 1999.9),
      null,
    );
    const hit = { energy: 2000, momentum };
    const { split: pieces, scenes } = requireArchetypeFixture(wall.reader.read({
      type: "broken", state: {}, hit, scenes: true,
    }));
    assert.ok(pieces !== null && pieces.remainder !== null);
    // Courses 4 to 7 have their middles inside the breach: two blocks in each even course, three in each odd one.
    assert.equal(pieces.fragments.length, 10);
    assert.ok(scenes?.remainder);
    assert.deepEqual(scenes.fragments.map(({ id }) => id), pieces.fragments.map(({ id }) => id));
    const ids = [scenes.remainder.id, ...scenes.fragments.map(({ scene }) => scene.id)];
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(requireArchetypeFixture(wall.reader.read({ type: "broken", state: {}, hit })).scenes, undefined);
    assert.equal(requireArchetypeFixture(wall.reader.read({
      type: "broken", state: {}, hit: { ...hit, energy: 1999.9 }, scenes: true,
    })).scenes, undefined);
    const { breach } = BREACHING;
    const blocks = pieces.fragments.map(({ model: archetype }) => {
      assert.equal(archetype.parts.length, 1);
      const part = archetype.parts[0]!;
      assert.deepEqual(part, wall.model.parts.find(({ id }) => id === part.id));
      return rectangle(wall, part.id);
    });
    for (const block of blocks) {
      assert.ok(
        Math.abs((block.left + block.right) / 2 - breach.centre) <=
          breach.width / 2,
      );
      const middle: number = (block.low + block.high) / 2;
      assert.ok(
        middle >= breach.bottom && middle <= breach.bottom + breach.height,
      );
      near(
        block.right - block.left,
        AutoMovieArchetypeWall.MODULE.length,
        "block length",
        1e-12,
      );
      near(
        block.high - block.low,
        AutoMovieArchetypeWall.MODULE.height,
        "block height",
        1e-12,
      );
    }
    // Each course's head joints fall over the middles of the blocks below.
    for (const lower of blocks)
      for (const upper of blocks.filter(
        (block) => Math.abs(block.low - lower.high) <= 1e-12,
      )) {
        const shift: number =
          (upper.left - lower.left) /
          (AutoMovieArchetypeWall.MODULE.length / 2);
        near(Math.abs(shift % 2), 1, "half bond", 1e-9);
      }
    assert.equal(
      pieces.remainder.parts.length + blocks.length,
      wall.model.parts.length,
    );
  });

  test("breaks a brick wall into its own bricks", (): void => {
    const block = { length: 0.225, height: 0.075 };
    const wall = build({ ...BREACHING, breach: { ...BREACHING.breach, block } });
    const pieces = impact(wall, BREACHING.fractureEnergy);
    assert.ok(pieces !== null);
    const { breach } = BREACHING;
    assert.ok(pieces.fragments.length > (breach.width * breach.height) / (2 * block.length * block.height));
    for (const { model: brick } of pieces.fragments) {
      const box = rectangle(wall, brick.parts[0]!.id);
      near(box.right - box.left, block.length, "brick length", 1e-12);
      near(box.high - box.low, block.height, "brick height", 1e-12);
    }
  });

  test("keeps a wall without a breach one slab that does not break", (): void => {
    const wall = build(WALL_INPUTS.low);
    assert.deepEqual(
      wall.model.parts.map(({ id }) => id),
      ["wall"],
    );
    assert.equal(
      impact(wall, 1e6),
      null,
    );
  });

  const reports = (
    params: AutoMovieArchetypeWall.IParams,
    ...axes: (string | number)[]
  ): void => {
    const faulty = obstacleCompiler.model.compile(AutoMovieArchetypeWall.create(params));
    const faults = requireDrawnFaults(faulty, JSON.stringify(params));
    // What follows from a wrong statement of the draw is named beside it.
    const stated = faults.filter(({ segments }) => segments[0] === "draw");
    assert.deepEqual(
      (stated.length === 0 ? faults : stated).map((error) =>
        error.segments.at(-1),
      ),
      axes,
      JSON.stringify(params),
    );
  };

  test("reports a calibration that is not positive by the parameter's name", (): void => {
    for (const energy of [0, -1, Infinity, NaN])
      reports({ ...BREACHING, fractureEnergy: energy }, "fractureEnergy");
  });

  test("a breach that reaches past the wall takes the blocks it meets", (): void => {
    const { height, length, breach, fractureEnergy } = BREACHING;
    const right = length / 2;
    for (const [past, within] of [
      [{ ...breach, bottom: -0.1 }, { ...breach, bottom: 0, height: breach.height - 0.1 }],
      [{ ...breach, bottom: 2, height: 0.6 }, { ...breach, bottom: 2, height: height - 2 }],
      [{ ...breach, centre: 1, width: 0.5 }, { ...breach, centre: (0.75 + right) / 2, width: right - 0.75 }],
    ] as const) {
      const [taken, held] = [past, within].map((breach) =>
        impact(build({ ...BREACHING, breach }), fractureEnergy)?.fragments.length);
      assert.ok(taken !== undefined && taken > 0);
      assert.equal(taken, held);
    }
  });

  test("reports a breach without its calibration, without an area or holding no block", (): void => {
    const { breach, fractureEnergy, ...whole } = BREACHING;
    reports({ ...whole, breach }, "fractureEnergy");
    reports({ ...whole, fractureEnergy }, "fragments");
    for (const off of [
      { ...breach, width: 0 },
      // Below the first course's middle, so no block's centre lies inside.
      { ...breach, bottom: 0, height: 0.05 },
    ])
      // Both fragments[0] (no loose solids) and parts[0].shape.rule are reported.
      reports({ ...BREACHING, breach: off }, 0, "rule");
    // Both upper corners of its outline, plus the empty breach and fragment.
    reports({ ...BREACHING, breach: { ...breach, height: NaN } }, 0, 0, "y", "y");
  });
});

function obstacleSpan(
  publication: IAutoMovieModelPublication,
  axis: "x" | "y" | "z",
  parts: readonly string[] | null = null,
): readonly [number, number] {
  const reader = requireArchetypeFixture(
    obstacleCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const { min, max } = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts, along: { x: 0, y: 0, z: 0, [axis]: 1 },
  }));
  return [min, max];
}

describe("a crosstie", (): void => {
  test("lies on the ground before the origin with its top and front ledge on its upper face", (): void => {
    for (const seed of [1, 2, 3]) {
      const tie = requireArchetypeFixture(
        obstacleCompiler.model.compile(AutoMovieArchetypeCrosstie.create({ ...OBSTACLE_INPUTS.crosstie }, seed)),
      );
      const { length, height, width } = tie.model.dimensions;
      const [left, right] = obstacleSpan(tie, "x");
      const [low, high] = obstacleSpan(tie, "y");
      const [back, front] = obstacleSpan(tie, "z");
      near(right - left, length!, "length", 1e-12);
      near(low, 0, "ground", 1e-12);
      near(high, height!, "height", 1e-12);
      near(back, 0, "back face", 1e-12);
      near(front, width!, "width", 1e-12);
      const top = tie.model.affordances.find((site) => site.id === "top")!;
      near(top.frame.translation.y, height!, "top height", 1e-12);
      assert.equal(top.depth, width);
      const edge = tie.model.affordances.find((site) => site.id === "edge")!;
      near(edge.frame.translation.z, width!, "ledge at the front", 1e-12);
      assert.equal(edge.length, length);
    }
  });

  test("builds a named section and tieLength and reports a nonpositive mass", (): void => {
    const tie = requireArchetypeFixture(
      obstacleCompiler.model.compile(
        AutoMovieArchetypeCrosstie.create({
          ...OBSTACLE_INPUTS.crosstie,
          section: "6x8in",
          tieLength: "9ft",
        }),
      ),
    );
    const [left, right] = obstacleSpan(tie, "x");
    const [, high] = obstacleSpan(tie, "y");
    const [, front] = obstacleSpan(tie, "z");
    near(right - left, 9 * 12 * INCH, "9ft length", 1e-12);
    near(high, 6 * INCH, "6in height", 1e-12);
    near(front, 8 * INCH, "8in width", 1e-12);
    requireDrawnFaults(
      obstacleCompiler.model.compile(
        AutoMovieArchetypeCrosstie.create({ ...OBSTACLE_INPUTS.crosstie, mass: 0 }, 1),
      ),
    );
  });
});

describe("rope stanchions", (): void => {
  // Test installation: 40 in posts 6 ft apart on 14.5 in bases with a 1.5 in rope.
  const LENGTH: number = 72 * INCH;
  const HEIGHT: number = 40 * INCH;
  const POST: number = 2.75 * INCH;
  const BASE: number = 14.5 * INCH;
  const ROPE: number = 1.5 * INCH;

  test("stand their posts on their bases and grip each shaft at mid height", (): void => {
    const stanchions = requireArchetypeFixture(
      obstacleCompiler.model.compile(AutoMovieArchetypeRopeStanchions.create({ ...OBSTACLE_INPUTS.ropeAndPosts }, 3)),
    );
    const thickness: number = OBSTACLE_INPUTS.ropeAndPosts.plate;
    for (const [id, x] of [
      ["leftPost", LENGTH / 2],
      ["rightPost", -LENGTH / 2],
    ] as const) {
      const [baseLow, baseHigh] = obstacleSpan(stanchions, "y", [`${id}-base`]);
      near(baseLow, 0, `${id} on the ground`);
      near(baseHigh, thickness, `${id} base thickness`);
      const [left, right] = obstacleSpan(stanchions, "x", [`${id}-base`]);
      near(right - left, BASE, `${id} base diameter`);
      near((left + right) / 2, x, `${id} base centre`);
      const [low, high] = obstacleSpan(stanchions, "y", [`${id}-post`]);
      near(low, thickness, `${id} post foot`);
      near(high, HEIGHT, `${id} post top`);
      const [inner, outer] = obstacleSpan(stanchions, "x", [`${id}-post`]);
      near(outer - inner, POST, `${id} post diameter`);
      const grip = stanchions.model.affordances.find((site) => site.id === id)!;
      near(grip.frame.translation.x, x, `${id} grip x`);
      near(grip.frame.translation.y, HEIGHT / 2, `${id} grip height`);
      near(grip.frame.translation.z, BASE / 2, `${id} grip z`);
      near(grip.aperture!, POST, `${id} aperture`);
      near(grip.length!, HEIGHT, `${id} grip length`);
    }
  });

  test("hang the rope with its top at the post tops between the shafts", (): void => {
    const stanchions = requireArchetypeFixture(
      obstacleCompiler.model.compile(AutoMovieArchetypeRopeStanchions.create({ ...OBSTACLE_INPUTS.ropeAndPosts }, 3)),
    );
    const [left, right] = obstacleSpan(stanchions, "x", ["rope"]);
    near(right - left, LENGTH - POST, "rope run");
    near(obstacleSpan(stanchions, "y", ["rope"])[1], HEIGHT, "rope top");
    const rope = stanchions.model.affordances.find((site) => site.id === "rope")!;
    near(rope.frame.translation.x, 0, "rope x");
    near(rope.frame.translation.y, HEIGHT - ROPE / 2, "rope y");
    near(rope.frame.translation.z, BASE / 2, "rope z");
    near(rope.length!, LENGTH - POST, "rope length");
    near(rope.aperture!, ROPE, "rope aperture");
  });

  const slack = (change: Partial<Record<AutoMovieArchetypeRopeStanchions.Dimension, number>>) =>
    obstacleCompiler.model.compile(AutoMovieArchetypeRopeStanchions.create({
      ...OBSTACLE_INPUTS.ropeAndPosts,
      ...change,
    }, 3));

  test("hang a slack rope from the post tops down to its author's sag", (): void => {
    const sag = 0.25;
    const stanchions = requireArchetypeFixture(slack({ sag }));
    const [left, right] = obstacleSpan(stanchions, "x", ["rope"]);
    // The round ends of the tilted outer pieces reach into the shafts they are made fast to.
    near(right - left, LENGTH - POST + ROPE, "rope run");
    const [low, high] = obstacleSpan(stanchions, "y", ["rope"]);
    near(high, HEIGHT, "rope ends");
    near(low, HEIGHT - ROPE - sag, "rope middle");
    const rope = stanchions.model.affordances.find((site) => site.id === "rope")!;
    near(rope.frame.translation.x, 0, "rope x");
    near(rope.frame.translation.y, HEIGHT - ROPE / 2 - sag, "rope y");
    near(rope.frame.translation.z, BASE / 2, "rope z");
    near(rope.length!, (LENGTH - POST) / 9, "gripped length");
  });

  test("reports a rope on the ground or on a base and bases that meet", (): void => {
    for (const [change, reason] of [
      [{ sag: 1 }, "The rope hangs clear of the ground."],
      [{ plate: 0.99 }, "enters"],
      [{ length: 0.3 }, "enters"],
      [{ post: 0.4 }, "over the edge"],
    ] as const) {
      const faulty = slack(change);
      const faults = requireDrawnFaults(faulty, JSON.stringify(change));
      assert.ok(
        faults.some((error) => JSON.stringify(error).includes(reason)),
        `${JSON.stringify(change)}: ${JSON.stringify(faults)}`,
      );
    }
  });
});

describe("a sandbag", (): void => {
  test("lies on the ground with a carrying handle across each end's top", (): void => {
    for (const seed of [1, 2]) {
      const bag = requireArchetypeFixture(
        obstacleCompiler.model.compile(AutoMovieArchetypeSandbag.create({ ...OBSTACLE_INPUTS.sandbag }, seed)),
      );
      const { length, height, width } = bag.model.dimensions;
      near(obstacleSpan(bag, "y")[0], 0, "ground");
      for (const [id, sign] of [
        ["leftEnd", 1],
        ["rightEnd", -1],
      ] as const) {
        const handle = bag.model.affordances.find((site) => site.id === id)!;
        assert.deepEqual(handle.frame.translation, {
          x: (sign * length!) / 2,
          y: height,
          z: width! / 2,
        });
        assert.equal(handle.length, width);
      }
      assert.equal(bag.model.affordances.find((site) => site.id === "top")!.frame.translation.y, height);
    }
  });

  const own = (change: Partial<Record<AutoMovieArchetypeSandbag.Dimension, number>>) =>
    obstacleCompiler.model.compile(AutoMovieArchetypeSandbag.create({
      length: 0.55, height: 0.14, width: 0.33, edge: 0.04, mass: 22,
      ...change,
    }));

  test("takes its author's sizes and is stepped on inside its cut edges", (): void => {
    const bag = requireArchetypeFixture(own({}));
    for (const [axis, size] of [["x", 0.55], ["y", 0.14], ["z", 0.33]] as const) {
      const [least, most] = obstacleSpan(bag, axis);
      near(most - least, size, `size along ${axis}`, 1e-9);
    }
    const top = bag.model.affordances.find((site) => site.id === "top")!;
    near(top.depth!, 0.33 - 2 * 0.04, "flat top", 1e-9);
    const edge = bag.model.affordances.find((site) => site.id === "edge")!;
    near(edge.frame.translation.y, 0.14, "ledge height", 1e-9);
    near(edge.frame.translation.z, 0.33 - 0.04, "ledge", 1e-9);
  });

  test("reports edges that leave no flat face", (): void => {
    for (const change of [{ edge: 0.07 }, { width: 0.08 }, { height: 0 }])
      requireDrawnFaults(own(change), JSON.stringify(change));
  });
});
