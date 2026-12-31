import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieArchetypeElevator } from "../../templates/architecture/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeEscalator } from "../../templates/architecture/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeMovingWalkway } from "../../templates/architecture/AutoMovieArchetypeMovingWalkway";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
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
const asModel = (part: ReturnType<typeof AutoMovieArchetypeMovingWalkway.part>) =>
  AutoMovieArchetypePart.model("case", AutoMovieArchetypePart.use(part));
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
  // KONE MonoSpace's 2.2 m car over a 2.1 m door.
  test("stands its stated door and call button in the maker's car and slides each leaf clear of the door", (): void => {
    const { model, reader } = prepareArchetype(
      AutoMovieArchetypeElevator.part({
        mass: 750, wall: 0.05, leaf: 0.03, height: 2.2, doorHeight: 2.1, door: 1.06, callHeight: 1.1,
      }),
      { tables: ["extent"], sites: [] },
    );
    const site = (name: string) => model.affordances.find(({ id }) => id === name)!;
    near(site("entrance").width!, 1.06, "door width");
    near(site("entrance").height!, 2.1, "door height");
    near(site("call").frame.translation.y, 1.1, "call button");
    near(archetypeExtent(reader, "y", ["roof"]).low, 2.2, "car height", 1e-6);
    const state = { leftDoor: [site("leftDoor").travel!], rightDoor: [site("rightDoor").travel!] };
    near(archetypeExtent(reader, "x", ["leftDoor-leaf"], state).low, 0.53, "left", 1e-3);
    near(archetypeExtent(reader, "x", ["rightDoor-leaf"], state).high, -0.53, "right", 1e-3);
  });
});

describe("a moving walkway", (): void => {
  test("lays its band between a landing before the entry comb and one after the exit", (): void => {
    const shared = { width: 1.2, length: 40, plate: frame.plate };
    const walkway = requireArchetypeFixture(transport.model.compile(
      asModel(AutoMovieArchetypeMovingWalkway.part({ ...frame, ...shared, handrail: 1 })),
    )).model;
    const entry = walkway.affordances.find(({ id }) => id === "entryLanding")!.frame.translation;
    const exit = walkway.affordances.find(({ id }) => id === "exitLanding")!.frame.translation;
    assert.ok(entry.z < 0, `entry ${entry.z}`);
    near(exit.z, 40 - entry.z, "exit mirrors entry");
    near(entry.y, 0, "entry height");
    near(exit.y, 0, "exit height");
    // A stated length may be shorter than any the maker offers.
    const short = requireArchetypeFixture(transport.model.compile(
      asModel(AutoMovieArchetypeMovingWalkway.part({ ...frame, ...shared, handrail: 1, length: 5 })),
    )).model;
    near(short.affordances.find(({ id }) => id === "exitLanding")!.frame.translation.z, 5 - entry.z, "exit of a short walkway");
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
        asModel(AutoMovieArchetypeEscalator.part({ ...frame, incline: 30, speed, rise })),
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
      asModel(AutoMovieArchetypeEscalator.part({ ...frame, incline: 30, speed: 0.5, rise: 4.5 })),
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
      asModel(AutoMovieArchetypeEscalator.part({ ...frame, incline: 40, transition, rise }));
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
        asModel(AutoMovieArchetypeEscalator.part({ ...frame, ...params })),
      );
      const faults = requireDrawnFaults(faulty, JSON.stringify(params));
      assert.deepEqual(
        faults.map(({ segments }) => segments.at(-1) === "value" ? segments.at(-2) : segments.at(-1)),
        [params.rise > 6 ? "rise" : "speed"],
      );
    }
    assert.ok(transport.model.compile(
      asModel(AutoMovieArchetypeEscalator.part({ ...frame, incline: 35, rise: 6, speed: 0.5 })),
    ).success);
  });
});
