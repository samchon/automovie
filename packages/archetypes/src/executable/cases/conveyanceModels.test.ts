import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";

const transport = new AutoMovieCompiler();
afterAll((): void => transport.close());

const frame = {
  plate: 0.05,
  landing: 1,
  railOffset: 0.1,
  railDiameter: 0.08,
  mass: 7500,
};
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
    const shared = { width: 1.2, length: 40, plate: frame.plate };
    const walkway = requireArchetypeFixture(transport.model.compile(
      AutoMovieArchetypeMovingWalkway.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 98, column: 7 },  ...frame, ...shared, handrail: 1 }, 3),
    )).model;
    const belt = requireArchetypeFixture(transport.model.compile(
      AutoMovieArchetypeMovingWalkway.belt({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 101, column: 7 },  ...shared, mass: 1400 }),
    )).model;
    const entry = walkway.affordances.find(({ id }) => id === "entryLanding")!.frame.translation;
    const exit = walkway.affordances.find(({ id }) => id === "exitLanding")!.frame.translation;
    const band = walkway.affordances.find(({ id }) => id === "band")!;
    assert.deepEqual(belt.affordances[0]!.frame, band.frame);
    assert.equal(belt.affordances[0]!.depth, band.depth);
    assert.equal(belt.properties!.mass, 1400);
    assert.ok(entry.z < 0, `entry ${entry.z}`);
    near(exit.z, 40 - entry.z, "exit mirrors entry");
    near(entry.y, 0, "entry height");
    near(exit.y, 0, "exit height");
    // A stated length may be shorter than any the maker offers.
    const short = requireArchetypeFixture(transport.model.compile(
      AutoMovieArchetypeMovingWalkway.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 115, column: 7 },  ...frame, ...shared, handrail: 1, length: 5 }, 3),
    )).model;
    near(short.affordances.find(({ id }) => id === "exitLanding")!.frame.translation.z, 5 - entry.z, "exit of a short walkway");
  });
});

describe("an escalator's moving tread", (): void => {
  test("is one 0.4 m step under its origin, a handrail grip 0.1 m outside each edge", (): void => {
    const shared = { ...frame, width: 1, handrail: 0.9 };
    const escalator = requireArchetypeFixture(transport.model.compile(
      AutoMovieArchetypeEscalator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 126, column: 7 },  ...shared, incline: 30, speed: 0.5, rise: 4 }, 6),
    )).model;
    const publication = requireArchetypeFixture(transport.model.compile(
      AutoMovieArchetypeEscalator.tread({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 129, column: 7 },  ...shared, mass: 15 }),
    ));
    const tread = publication.model;
    assert.equal(tread.dimensions.width, escalator.dimensions.width);
    const body = requireArchetypeFixture(transport.model.product(publication, { type: "body" }));
    const reader = requireArchetypeFixture(transport.model.prepare(publication, {
      sites: [], tables: ["extent"],
    }));
    assert.deepEqual(
      [
        tread.dimensions.width,
        tread.dimensions.depth,
        tread.dimensions.mass,
        body!.mass,
      ],
      [1, 0.4, 15, 15],
    );

    const { min: low, max: high } = requireArchetypeFixture(reader.read({ type: "extent", parts: ["tread"], state: {}, along: { x: 0, y: 1, z: 0 } }));
    near(high, 0, "top");
    near(high - low, 0.05, "plate");
    const { min: left, max: right } = requireArchetypeFixture(reader.read({ type: "extent", parts: ["tread"], state: {}, along: { x: 1, y: 0, z: 0 } }));
    near(right - left, 1, "across");

    const top = tread.affordances.find(({ id }) => id === "tread")!;
    assert.equal(top.kind, "surface");
    near(top.frame.translation.y, 0, "surface height");
    near(top.width!, 1, "surface width");
    near(top.depth!, 0.4, "surface depth");

    for (const [id, x] of [
      ["leftRail", 0.6],
      ["rightRail", -0.6],
    ] as const) {
      const rail = tread.affordances.find((site) => site.id === id)!;
      assert.equal(rail.kind, "handle");
      near(rail.frame.translation.x, x, `${id} beside`);
      near(rail.frame.translation.y, 0.9, `${id} height`);
      near(rail.frame.translation.z, 0, `${id} along`);
      near(rail.length!, 0.4, `${id} length`);
      near(rail.aperture!, 0.08, `${id} round`);
    }
  });
});

describe("escalator treads of other sizes", (): void => {
  const location = { file: "src/executable/cases/conveyanceModels.test.ts", line: 174, column: 1 };
  const read = (declaration: Parameters<typeof transport.model.compile>[0], part: string, along: { x: number; y: number; z: number }) => {
    const publication = requireArchetypeFixture(transport.model.compile(declaration));
    const reader = requireArchetypeFixture(transport.model.prepare(publication, { sites: [], tables: ["extent"] }));
    return {
      model: publication.model,
      extent: requireArchetypeFixture(reader.read({ type: "extent", parts: [part], state: {}, along })),
    };
  };
  const UP = { x: 0, y: 1, z: 0 };

  test("takes its author's width, plate, rail offset and handrail height", (): void => {
    for (const { width, plate, railOffset, handrail, mass } of [
      { width: 0.6, plate: 0.03, railOffset: 0.08, handrail: 1, mass: 9 },
      { width: 0.8, plate: 0.09, railOffset: 0.15, handrail: 1.1, mass: 21 },
    ]) {
      const { model, extent } = read(
        AutoMovieArchetypeEscalator.tread({ location, width, plate, railOffset, handrail, mass, railDiameter: 0.07 }),
        "tread",
        UP,
      );
      near(extent.max - extent.min, plate, "plate");
      const rail = model.affordances.find(({ id }) => id === "leftRail")!;
      near(rail.frame.translation.x, width / 2 + railOffset, "beside");
      near(rail.frame.translation.y, handrail, "height");
      near(model.affordances.find(({ id }) => id === "tread")!.width!, width, "width");
      assert.equal(model.dimensions.mass, mass);
    }
  });

  test("clears the place of its moving steps on every incline", (): void => {
    for (const incline of [27.3, 30, 35] as const) {
      const params = { ...frame, location, incline, speed: 0.5, rise: 4, width: 1, handrail: 0.9 } as const;
      const { extent } = read(AutoMovieArchetypeEscalator.create({ ...params, moving: true }, 6), "lowerSteps", UP);
      near(extent.max, -(frame.plate + 0.2), "under a level step");
      // Square to the incline, the band's top against a level step's lower uphill
      // and downhill corners.
      const slope = (incline * Math.PI) / 180;
      const normal = { x: 0, y: Math.cos(slope), z: -Math.sin(slope) };
      const still = read(AutoMovieArchetypeEscalator.create(params, 6), "inclineSteps", normal);
      const moved = read(AutoMovieArchetypeEscalator.create({ ...params, moving: true }, 6), "inclineSteps", normal);
      const corner = -frame.plate * Math.cos(slope) - 0.2 * Math.sin(slope);
      assert.ok(moved.extent.max - still.extent.max <= corner, `${incline} degrees`);
    }
  });
});

describe("an escalator", (): void => {
  // EN 115-1's speed and rise steps.
  test("sizes its transitions by speed and rise", (): void => {
    for (const [speed, rise, level, upper, lower] of [
      [0.5, 4, 2, 1, 1],
      [0.5, 6, 2, 1, 1],
      [0.5, 6.001, 3, 1, 1],
      [0.5, 8, 3, 1, 1],
      [0.65, 4, 3, 1.5, 1],
      [0.65, 8, 3, 1.5, 1],
      [0.75, 4, 4, 2.6, 2],
    ] as const) {
      const { dimensions } = requireArchetypeFixture(transport.model.compile(
        AutoMovieArchetypeEscalator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 187, column: 9 },  ...frame, incline: 30, speed, rise }, 6),
      )).model;
      assert.deepEqual(
        [dimensions.level, dimensions.upperRadius, dimensions.lowerRadius],
        [level, upper, lower],
        `${speed} m/s over ${rise} m`,
      );
    }
  });

  test("lands below the comb at the floor and above at the rise", (): void => {
    const escalator = requireArchetypeFixture(transport.model.compile(
      AutoMovieArchetypeEscalator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 199, column: 7 },  ...frame, incline: 30, speed: 0.5, rise: 4.5 }, 6),
    )).model;
    const lower = escalator.affordances.find(({ id }) => id === "lowerLanding")!.frame.translation;
    const upper = escalator.affordances.find(({ id }) => id === "upperLanding")!.frame.translation;
    near(lower.x, 0, "lower x");
    near(lower.y, 0, "lower floor");
    assert.ok(lower.z < 0, `lower ${lower.z}`);
    near(upper.y, 4.5, "upper floor");
    assert.ok(upper.z > 0, `upper ${upper.z}`);
  });

  test("climbs its author's own incline between transitions of the author's own", (): void => {
    const own = (rise: number, transition: AutoMovieArchetypeEscalator.ITransition) =>
      AutoMovieArchetypeEscalator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 262, column: 7 },  ...frame, incline: 40, transition, rise }, 6);
    const { affordances, dimensions } = requireArchetypeFixture(transport.model.compile(
      own(3, { level: 2, upperRadius: 1.2, lowerRadius: 0.9 }),
    )).model;
    near(affordances.find(({ id }) => id === "upperLanding")!.frame.translation.y, 3, "upper floor");
    assert.deepEqual(
      [dimensions.incline, dimensions.level, dimensions.upperRadius, dimensions.lowerRadius],
      [40, 2, 1.2, 0.9],
    );
    assertArchetypeFault(
      own(0.3, { level: 2, upperRadius: 2, lowerRadius: 2 }),
      /leave an incline between them/,
    );
  });

  test("reports 35 degrees above a 6 m rise or 0.5 m/s", (): void => {
    for (const params of [
      { incline: 35, rise: 7, speed: 0.5 },
      { incline: 35, rise: 4, speed: 0.65 },
    ] as const) {
      const faulty = transport.model.compile(
        AutoMovieArchetypeEscalator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 216, column: 9 },  ...frame, ...params }, 6),
      );
      const faults = requireDrawnFaults(faulty, JSON.stringify(params));
      assert.deepEqual(
        faults.map(({ segments }) => segments.at(-1) === "value" ? segments.at(-2) : segments.at(-1)),
        [params.rise > 6 ? "rise" : "speed"],
      );
    }
    assert.ok(transport.model.compile(
      AutoMovieArchetypeEscalator.create({ location: { file: "src/executable/cases/conveyanceModels.test.ts", line: 225, column: 7 },  ...frame, incline: 35, rise: 6, speed: 0.5 }, 6),
    ).success);
  });
});
