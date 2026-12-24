import { SPORT_INPUTS } from "../../../executable/cases/internal/SPORT_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeBasketballHoop } from "../court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeFieldGoal } from "./AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeGoal } from "./AutoMovieArchetypeGoal";

const inputs: Readonly<Record<AutoMovieArchetypeGoal.Kind, AutoMovieArchetypeGoal.IParams>> = {
  footballGoal: { ...SPORT_INPUTS.footballGoal, kind: "footballGoal", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 15, column: 71 } },
  fieldHockeyGoal: { ...SPORT_INPUTS.fieldHockeyGoal, kind: "fieldHockeyGoal", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 16, column: 80 } },
  iceHockeyGoal: { ...SPORT_INPUTS.iceHockeyGoal, kind: "iceHockeyGoal", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 17, column: 74 } },
  lacrosseGoal: { ...SPORT_INPUTS.lacrosseGoal, kind: "lacrosseGoal", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 18, column: 71 } },
  handballGoal: { ...SPORT_INPUTS.handballGoal, kind: "handballGoal", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 19, column: 71 } },
  basketballHoop: { ...SPORT_INPUTS.basketballHoop, kind: "basketballHoop", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 20, column: 77 } },
  volleyballNet: { ...SPORT_INPUTS.volleyballNet, kind: "volleyballNet", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 21, column: 74 } },
  tennisNet: { ...SPORT_INPUTS.tennisNet, kind: "tennisNet", location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 22, column: 62 } },
};

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeGoal.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  footballGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.footballGoal, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 32, column: 94 }, kind: "footballGoal" }, seed),
  fieldHockeyGoal: (seed) =>
    AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.fieldHockeyGoal, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 34, column: 75 }, kind: "fieldHockeyGoal" }, seed),
  iceHockeyGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.iceHockeyGoal, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 35, column: 96 }, kind: "iceHockeyGoal" }, seed),
  lacrosseGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.lacrosseGoal, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 36, column: 94 }, kind: "lacrosseGoal" }, seed),
  handballGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.handballGoal, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 37, column: 94 }, kind: "handballGoal" }, seed),
  basketballHoop: (seed) => AutoMovieArchetypeBasketballHoop.create({ ...SPORT_INPUTS.basketballHoop, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 38, column: 103 } }, seed),
  volleyballNet: (seed) => AutoMovieArchetypeVolleyballNet.create({ ...SPORT_INPUTS.volleyballNet, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 39, column: 100 } }, seed),
  tennisNet: (seed) => AutoMovieArchetypeTennisNet.create({ ...SPORT_INPUTS.tennisNet, location: { file: "src/models/sport/field/AutoMovieArchetypeGoal.test.ts", line: 40, column: 88 } }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeGoal.KINDS,
      (kind, seed) => AutoMovieArchetypeGoal.create(inputs[kind], seed),
      OWN,
    ),
    [],
  );
});

test("lists each kind's own family as its producer", (): void => {
  for (const kind of AutoMovieArchetypeGoal.KINDS) {
    const input = inputs[kind];
    const listed = AutoMovieArchetypeGoal.PRODUCERS[kind] as (
      params: AutoMovieArchetypeGoal.IParams, seed: number,
    ) => IAutoMovieModelDeclaration;
    assert.deepEqual(listed(input, 3).parts, AutoMovieArchetypeGoal.create(input, 3).parts, kind);
  }
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeGoal.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeGoal.create({ ...inputs[kind], ...dimensions }, 1),
    ),
    [],
  );
});
