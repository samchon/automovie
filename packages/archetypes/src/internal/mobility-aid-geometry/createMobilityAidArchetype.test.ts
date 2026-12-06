import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { caneMobilityAidConstruction } from "./caneMobilityAidConstruction";
import { createMobilityAidArchetype } from "./createMobilityAidArchetype";
import { infusionStandMobilityAidConstruction } from "./infusionStandMobilityAidConstruction";
import { walkerMobilityAidConstruction } from "./walkerMobilityAidConstruction";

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

describe("createMobilityAidArchetype", (): void => {
  test("hands each saved kind to that kind's construction with the same seed", (): void => {
    for (const seed of SEEDS) {
      assertSameModel(
        createMobilityAidArchetype({ kind: "cane" }, seed),
        caneMobilityAidConstruction({}, seed),
        `cane ${seed}`,
      );
      assertSameModel(
        createMobilityAidArchetype({ kind: "walker" }, seed),
        walkerMobilityAidConstruction({}, seed),
        `walker ${seed}`,
      );
      assertSameModel(
        createMobilityAidArchetype({ kind: "infusionStand" }, seed),
        infusionStandMobilityAidConstruction({}, seed),
        `infusionStand ${seed}`,
      );
    }
  });

  test("passes the authored scene id through to the selected construction", (): void => {
    assert.equal(createMobilityAidArchetype({ kind: "walker", id: "walker-7" }).id, "walker-7");
  });
});
