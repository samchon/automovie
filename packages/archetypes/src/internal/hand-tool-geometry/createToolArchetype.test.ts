import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createForkArchetype } from "./createForkArchetype";
import { createHammerArchetype } from "./createHammerArchetype";
import { createHandSawArchetype } from "./createHandSawArchetype";
import { createLadleArchetype } from "./createLadleArchetype";
import { createScrewdriverArchetype } from "./createScrewdriverArchetype";
import { createSpoonArchetype } from "./createSpoonArchetype";
import { createStagePrimingWireArchetype } from "./createStagePrimingWireArchetype";
import { createTableKnifeArchetype } from "./createTableKnifeArchetype";
import { createToolArchetype } from "./createToolArchetype";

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

describe("createToolArchetype", (): void => {
  test("hands each saved kind to that kind's producer with the same seed", (): void => {
    for (const seed of SEEDS) {
      assertSameModel(createToolArchetype({ kind: "hammer" }, seed), createHammerArchetype({}, seed), `hammer ${seed}`);
      assertSameModel(createToolArchetype({ kind: "saw" }, seed), createHandSawArchetype({}, seed), `saw ${seed}`);
      assertSameModel(createToolArchetype({ kind: "screwdriver" }, seed), createScrewdriverArchetype({}, seed), `screwdriver ${seed}`);
      assertSameModel(createToolArchetype({ kind: "spoon" }, seed), createSpoonArchetype({}, seed), `spoon ${seed}`);
      assertSameModel(createToolArchetype({ kind: "fork" }, seed), createForkArchetype({}, seed), `fork ${seed}`);
      assertSameModel(createToolArchetype({ kind: "ladle" }, seed), createLadleArchetype({}, seed), `ladle ${seed}`);
      assertSameModel(createToolArchetype({ kind: "knife" }, seed), createTableKnifeArchetype({}, seed), `knife ${seed}`);
      assertSameModel(
        createToolArchetype({ kind: "primingWire" }, seed),
        createStagePrimingWireArchetype({}, seed),
        `primingWire ${seed}`,
      );
    }
  });

  test("passes the authored scene id through to the selected producer", (): void => {
    assert.equal(createToolArchetype({ kind: "spoon", id: "spoon-7" }).id, "spoon-7");
  });
});
