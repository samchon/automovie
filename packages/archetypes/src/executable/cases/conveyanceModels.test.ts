import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

type Model = Parameters<typeof spanArchetypeParts>[0];

const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = 1e-9,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

const span = (
  model: Model,
  along: "x" | "y" | "z",
  part: string,
): readonly [number, number] =>
  spanArchetypeParts(model, [part], readArchetypeDirection(model, along));

describe("a lift car", (): void => {
  const compiler = new AutoMovieCompiler();
  afterAll((): void => compiler.close());
  function elevator(seed: number) {
    const car = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeElevator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 37, column: 7 },  mass: 750, wall: 0.05, leaf: 0.03 }, seed),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(car, {
      tables: ["extent"],
      sites: [],
    }));
    return { reader, sites: car.model.affordances };
  }
  // ADA Table 407.4.1 and 407.2.1.1, and KONE MonoSpace heights.
  test("draws ADA's door and call button with KONE's car and lower door heights", (): void => {
    const pairs = new Set<string>();
    for (let seed: number = 0; seed < 100; ++seed) {
      const { reader, sites } = elevator(seed);
      const entrance = sites.find(({ id }) => id === "entrance")!;
      const width: number = entrance.width!;
      assert.ok(width >= 1.049 && width <= 1.065, `${seed} width ${width}`);
      const call: number = sites.find(({ id }) => id === "call")!.frame.translation.y;
      assert.ok(call >= 0.38 && call <= 1.22, `${seed} call ${call}`);
      const roof = requireArchetypeFixture(reader.read({
        type: "extent",
        parts: ["roof"],
        state: {},
        along: { x: 0, y: 1, z: 0 },
      })).min;
      const door: number = entrance.height!;
      const cabin: number[] = [2.1, 2.2, 2.3, 2.4];
      const doors: number[] = [2.0, 2.1, 2.2, 2.3];
      assert.ok(
        cabin.some((value) => Math.abs(value - roof) <= 1e-6) &&
          doors.some((value) => Math.abs(value - door) <= 1e-6) &&
          door < roof,
        `${seed}: ${roof} over ${door}`,
      );
      pairs.add(`${roof.toFixed(2)}/${door.toFixed(2)}`);
    }
    assert.ok(pairs.size > 1, "one height pair only");
  });

  test("slides each leaf by half the clear width from the middle", (): void => {
    for (const seed of [0, 8, 21]) {
      const { reader, sites } = elevator(seed);
      const half: number = sites.find(({ id }) => id === "entrance")!.width! / 2;
      const state = {
        leftDoor: [sites.find(({ id }) => id === "leftDoor")!.travel!],
        rightDoor: [sites.find(({ id }) => id === "rightDoor")!.travel!],
      };
      const open = (part: string) => requireArchetypeFixture(reader.read({
        type: "extent",
        parts: [part],
        state,
        along: { x: 1, y: 0, z: 0 },
      }));
      near(open("leftDoor-leaf").min, half, `${seed} left`, 1e-3);
      near(open("rightDoor-leaf").max, -half, `${seed} right`, 1e-3);
    }
  });
});

describe("a moving walkway", (): void => {
  test("lays its band between a landing before the entry comb and one after the exit", (): void => {
    const walkway = requireArchetypeFixture(
      AutoMovieArchetypeMovingWalkway.create(
        { length: 40, width: 1.2, handrail: 1 },
        3,
      ),
    );
    const entry = walkway.affordance("entryLanding").frame.translation;
    const exit = walkway.affordance("exitLanding").frame.translation;
    assert.ok(entry.z < 0, `entry ${entry.z}`);
    near(exit.z, 40 - entry.z, "exit mirrors entry");
    near(entry.y, 0, "entry height");
    near(exit.y, 0, "exit height");
    const refused = AutoMovieArchetypeMovingWalkway.create({ length: 5 });
    assert.ok(!refused.success, "admitted");
    assert.deepEqual(
      refused.errors.map(({ path }) => path),
      ["length"],
    );
  });
});

describe("an escalator's moving tread", (): void => {
  test("is one 0.4 m step under its origin, a handrail grip 0.1 m outside each edge", (): void => {
    const escalator = requireArchetypeFixture(
      AutoMovieArchetypeEscalator.create({ width: 1, handrail: 0.9 }, 6),
    );
    const tread = AutoMovieArchetypeEscalator.tread(escalator);
    assert.deepEqual(
      [
        tread.dimensions.width,
        tread.dimensions.depth,
        tread.dimensions.mass,
        tread.body.mass,
      ],
      [1, 0.4, 15, 15],
    );

    const [low, high] = span(tread, "y", "tread");
    near(high, 0, "top");
    near(high - low, 0.05, "plate");
    const [left, right] = span(tread, "x", "tread");
    near(right - left, 1, "across");

    const top = tread.affordance("tread");
    assert.equal(top.kind, "surface");
    near(top.frame.translation.y, 0, "surface height");
    near(top.width!, 1, "surface width");
    near(top.depth!, 0.4, "surface depth");

    for (const [id, x] of [
      ["leftRail", 0.6],
      ["rightRail", -0.6],
    ] as const) {
      const rail = tread.affordance(id);
      assert.equal(rail.kind, "handle");
      near(rail.frame.translation.x, x, `${id} beside`);
      near(rail.frame.translation.y, 0.9, `${id} height`);
      near(rail.frame.translation.z, 0, `${id} along`);
      near(rail.length!, 0.4, `${id} length`);
      near(rail.aperture!, 0.08, `${id} round`);
    }
  });
});

describe("an escalator", (): void => {
  // EN 115-1's speed and rise steps.
  test("sizes its transitions by speed and rise", (): void => {
    for (const [speed, rise, level, upper, lower] of [
      [0.5, 4, 2, 1, 1],
      [0.5, 8, 3, 1, 1],
      [0.65, 4, 3, 1.5, 1],
      [0.65, 8, 3, 1.5, 1],
      [0.75, 4, 4, 2.6, 2],
    ] as const) {
      const { dimensions } = requireArchetypeFixture(
        AutoMovieArchetypeEscalator.create({ speed, rise }, 6),
      );
      assert.deepEqual(
        [dimensions.level, dimensions.upperRadius, dimensions.lowerRadius],
        [level, upper, lower],
        `${speed} m/s over ${rise} m`,
      );
    }
  });

  test("lands below the comb at the floor and above at the rise", (): void => {
    const escalator = requireArchetypeFixture(
      AutoMovieArchetypeEscalator.create({ rise: 4.5 }, 6),
    );
    const lower = escalator.affordance("lowerLanding").frame.translation;
    const upper = escalator.affordance("upperLanding").frame.translation;
    near(lower.x, 0, "lower x");
    near(lower.y, 0, "lower floor");
    assert.ok(lower.z < 0, `lower ${lower.z}`);
    near(upper.y, 4.5, "upper floor");
    assert.ok(upper.z > 0, `upper ${upper.z}`);
  });

  test("refuses 35 degrees above a 6 m rise or 0.5 m/s", (): void => {
    for (const params of [
      { incline: 35, rise: 7 },
      { incline: 35, rise: 4, speed: 0.65 },
    ] as const) {
      const refused = AutoMovieArchetypeEscalator.create(params);
      assert.ok(!refused.success, JSON.stringify(params));
      assert.deepEqual(
        refused.errors.map(({ path }) => path),
        ["incline"],
      );
    }
    assert.ok(
      AutoMovieArchetypeEscalator.create({ incline: 35, rise: 6, speed: 0.5 })
        .success,
    );
  });
});
