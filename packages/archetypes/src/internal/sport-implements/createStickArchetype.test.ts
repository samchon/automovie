import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCricketBatArchetype } from "./createCricketBatArchetype";
import { createFieldHockeyStickArchetype } from "./createFieldHockeyStickArchetype";
import { createIceHockeyStickArchetype } from "./createIceHockeyStickArchetype";
import { createLacrosseCrosseArchetype } from "./createLacrosseCrosseArchetype";
import { createStickArchetype } from "./createStickArchetype";

const PRODUCERS = {
  iceHockey: createIceHockeyStickArchetype,
  fieldHockey: createFieldHockeyStickArchetype,
  lacrosse: createLacrosseCrosseArchetype,
  cricketBat: createCricketBatArchetype,
};

describe("createStickArchetype", (): void => {
  test("hands each saved kind to that kind's producer with the same seed", (): void => {
    for (const kind of Object.keys(PRODUCERS) as (keyof typeof PRODUCERS)[])
      for (const seed of [0, 5, 41]) {
        const read = createStickArchetype({ kind }, seed);
        const made = PRODUCERS[kind]({}, seed);
        assert.equal(read.name, made.name, kind);
        assert.equal(read.body.mass, made.body.mass, `${kind} mass`);
        assert.equal(JSON.stringify(read.shapes()), JSON.stringify(made.shapes()), `${kind} shapes`);
      }
  });

  test("passes the authored parameters through to the producer", (): void => {
    assert.equal(createStickArchetype({ kind: "fieldHockey", mass: 0.6 }, 2).body.mass, 0.6);
  });
});
