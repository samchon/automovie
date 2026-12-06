import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createBugleArchetype } from "./createBugleArchetype";
import { createGuitarArchetype } from "./createGuitarArchetype";
import { createInstrumentArchetype } from "./createInstrumentArchetype";
import { createSideDrumArchetype } from "./createSideDrumArchetype";
import { createUprightPianoArchetype } from "./createUprightPianoArchetype";
import { createViolinArchetype } from "./createViolinArchetype";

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

describe("createInstrumentArchetype", (): void => {
  test("hands each saved kind to that kind's producer with the same seed", (): void => {
    for (const seed of SEEDS) {
      assertSameModel(
        createInstrumentArchetype({ kind: "uprightPiano" }, seed),
        createUprightPianoArchetype({}, seed),
        `uprightPiano ${seed}`,
      );
      assertSameModel(createInstrumentArchetype({ kind: "guitar" }, seed), createGuitarArchetype({}, seed), `guitar ${seed}`);
      assertSameModel(createInstrumentArchetype({ kind: "violin" }, seed), createViolinArchetype({}, seed), `violin ${seed}`);
      assertSameModel(createInstrumentArchetype({ kind: "sideDrum" }, seed), createSideDrumArchetype({}, seed), `sideDrum ${seed}`);
      assertSameModel(createInstrumentArchetype({ kind: "bugle" }, seed), createBugleArchetype({}, seed), `bugle ${seed}`);
    }
  });

  test("passes the authored scene id through to the selected producer", (): void => {
    assert.equal(createInstrumentArchetype({ kind: "bugle", id: "bugle-7" }).id, "bugle-7");
  });
});
