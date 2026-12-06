import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createCargoPodArchetype } from "./createCargoPodArchetype";
import { createMoldedCrateArchetype } from "./createMoldedCrateArchetype";
import { createPlankCofferArchetype } from "./createPlankCofferArchetype";
import { createScenicBasketArchetype } from "./createScenicBasketArchetype";
import { createScenicContainer } from "./createScenicContainer";
import { scenicPodScenicContainerConstruction } from "./scenicPodScenicContainerConstruction";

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

describe("createScenicContainer", (): void => {
  test("hands each basket, coffer and crate selector to its producer with the same seed", (): void => {
    for (const seed of SEEDS) {
      assertSameModel(
        createScenicContainer({ kind: "coilBasket" }, seed),
        createScenicBasketArchetype({ kind: "coilBasket" }, seed),
        `coilBasket ${seed}`,
      );
      assertSameModel(
        createScenicContainer({ kind: "woodenFishBasket" }, seed),
        createScenicBasketArchetype({ kind: "woodenFishBasket" }, seed),
        `woodenFishBasket ${seed}`,
      );
      assertSameModel(
        createScenicContainer({ kind: "plankCoffer" }, seed),
        createPlankCofferArchetype({}, seed),
        `plankCoffer ${seed}`,
      );
      assertSameModel(
        createScenicContainer({ kind: "moldedCrate" }, seed),
        createMoldedCrateArchetype({}, seed),
        `moldedCrate ${seed}`,
      );
    }
  });

  test("keeps a saved cargo pod's single top surface without the stacking mount", (): void => {
    for (const seed of SEEDS) {
      const saved: AutoMovieArchetype<string, string> = createScenicContainer(
        { kind: "cargoPod" },
        seed,
      );
      assertSameModel(
        saved,
        scenicPodScenicContainerConstruction({}, seed),
        `cargoPod ${seed}`,
      );
      assert.equal(affordanceIds(saved).includes("mount"), false, `saved ${seed}`);
      assert.equal(
        affordanceIds(createCargoPodArchetype({}, seed)).includes("mount"),
        true,
        `named ${seed}`,
      );
    }
  });

  test("passes the authored scene id through to the selected producer", (): void => {
    assert.equal(
      createScenicContainer({ kind: "moldedCrate", id: "crate-7" }).id,
      "crate-7",
    );
  });
});
