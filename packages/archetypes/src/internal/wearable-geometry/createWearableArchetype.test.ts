import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createCyclingHelmetArchetype } from "./createCyclingHelmetArchetype";
import { createHatArchetype } from "./createHatArchetype";
import { createSpectaclesArchetype } from "./createSpectaclesArchetype";
import { createWatchArchetype } from "./createWatchArchetype";
import { createWearableArchetype } from "./createWearableArchetype";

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

describe("createWearableArchetype", (): void => {
  test("hands each saved kind to that kind's producer with the same seed", (): void => {
    for (const seed of SEEDS) {
      assertSameModel(createWearableArchetype({ kind: "watch" }, seed), createWatchArchetype({}, seed), `watch ${seed}`);
      assertSameModel(createWearableArchetype({ kind: "hat" }, seed), createHatArchetype({}, seed), `hat ${seed}`);
      assertSameModel(createWearableArchetype({ kind: "spectacles" }, seed), createSpectaclesArchetype({}, seed), `spectacles ${seed}`);
      assertSameModel(createWearableArchetype({ kind: "helmet" }, seed), createCyclingHelmetArchetype({}, seed), `helmet ${seed}`);
    }
  });

  test("passes the authored scene id through to the selected producer", (): void => {
    assert.equal(createWearableArchetype({ kind: "hat", id: "hat-7" }).id, "hat-7");
  });
});
