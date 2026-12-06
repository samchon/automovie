import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createBroomArchetype } from "./createBroomArchetype";
import { createFishingRodArchetype } from "./createFishingRodArchetype";
import { createForestAxeArchetype } from "./createForestAxeArchetype";
import { createLongToolArchetype } from "./createLongToolArchetype";
import { createMopArchetype } from "./createMopArchetype";
import { createShovelArchetype } from "./createShovelArchetype";
import { createStageAtlatlArchetype } from "./createStageAtlatlArchetype";
import { createStageSlingArchetype } from "./createStageSlingArchetype";
import { createStageSpongeRammerArchetype } from "./createStageSpongeRammerArchetype";
import { createStageTrailHandspikeArchetype } from "./createStageTrailHandspikeArchetype";
import { createStageWormArchetype } from "./createStageWormArchetype";

const SEEDS: readonly (number | undefined)[] = [undefined, 7];

function affordanceIds<Id extends string>(
  model: AutoMovieArchetype<Id, string>,
): string[] {
  return model.affordances.map(
    (affordance: IAutoMovieAffordance<Id>): string => affordance.id,
  );
}

function assertSameModel<
  Read extends string,
  ReadDimension extends string,
  Made extends string,
  MadeDimension extends string,
>(
  read: AutoMovieArchetype<Read, ReadDimension>,
  made: AutoMovieArchetype<Made, MadeDimension>,
  label: string,
): void {
  assert.equal(read.id, made.id, `${label} id`);
  assert.equal(read.name, made.name, `${label} name`);
  assert.deepEqual(read.body, made.body, `${label} body`);
  assert.deepEqual(affordanceIds(read), affordanceIds(made), `${label} affordances`);
  assert.equal(
    JSON.stringify(read.shapes()),
    JSON.stringify(made.shapes()),
    `${label} shapes`,
  );
}

describe("createLongToolArchetype", (): void => {
  test("hands each saved kind to that kind's producer with the same seed", (): void => {
    for (const seed of SEEDS) {
      assertSameModel(createLongToolArchetype({ kind: "broom" }, seed), createBroomArchetype({}, seed), `broom ${seed}`);
      assertSameModel(createLongToolArchetype({ kind: "mop" }, seed), createMopArchetype({}, seed), `mop ${seed}`);
      assertSameModel(createLongToolArchetype({ kind: "shovel" }, seed), createShovelArchetype({}, seed), `shovel ${seed}`);
      assertSameModel(createLongToolArchetype({ kind: "forestAxe" }, seed), createForestAxeArchetype({}, seed), `forestAxe ${seed}`);
      assertSameModel(createLongToolArchetype({ kind: "fishingRod" }, seed), createFishingRodArchetype({}, seed), `fishingRod ${seed}`);
      assertSameModel(
        createLongToolArchetype({ kind: "spongeRammer" }, seed),
        createStageSpongeRammerArchetype({}, seed),
        `spongeRammer ${seed}`,
      );
      assertSameModel(createLongToolArchetype({ kind: "worm" }, seed), createStageWormArchetype({}, seed), `worm ${seed}`);
      assertSameModel(
        createLongToolArchetype({ kind: "trailHandspike" }, seed),
        createStageTrailHandspikeArchetype({}, seed),
        `trailHandspike ${seed}`,
      );
      assertSameModel(createLongToolArchetype({ kind: "sling" }, seed), createStageSlingArchetype({}, seed), `sling ${seed}`);
      assertSameModel(createLongToolArchetype({ kind: "atlatl" }, seed), createStageAtlatlArchetype({}, seed), `atlatl ${seed}`);
    }
  });

  test("passes the authored scene id through to the selected producer", (): void => {
    assert.equal(createLongToolArchetype({ kind: "mop", id: "mop-7" }).id, "mop-7");
  });
});
