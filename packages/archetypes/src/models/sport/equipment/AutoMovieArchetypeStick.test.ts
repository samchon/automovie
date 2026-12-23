import { SPORT_INPUTS } from "../../../executable/cases/internal/SPORT_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

const inputs: Readonly<Record<AutoMovieArchetypeStick.Kind, AutoMovieArchetypeStick.IParams>> = {
  iceHockey: { ...SPORT_INPUTS.iceHockey, kind: "iceHockey", location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 15, column: 62 } },
  fieldHockey: { ...SPORT_INPUTS.fieldHockey, kind: "fieldHockey", location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 16, column: 68 } },
  cricketBat: { ...SPORT_INPUTS.cricketBat, kind: "cricketBat", location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 17, column: 65 } },
  lacrosse: { ...SPORT_INPUTS.lacrosse, kind: "lacrosse", location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 18, column: 59 } },
};

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  iceHockey: (seed) => AutoMovieArchetypeIceHockeyStick.create({ ...SPORT_INPUTS.iceHockey, location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 28, column: 93 } }, seed),
  fieldHockey: (seed) => AutoMovieArchetypeFieldHockeyStick.create({ ...SPORT_INPUTS.fieldHockey, location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 29, column: 99 } }, seed),
  lacrosse: (seed) => AutoMovieArchetypeLacrosseCrosse.create({ ...SPORT_INPUTS.lacrosse, location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 30, column: 91 } }, seed),
  cricketBat: (seed) => AutoMovieArchetypeCricketBat.create({ ...SPORT_INPUTS.cricketBat, location: { file: "src/models/sport/equipment/AutoMovieArchetypeStick.test.ts", line: 31, column: 91 } }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeStick.KINDS,
      (kind, seed) => AutoMovieArchetypeStick.create(inputs[kind], seed),
      OWN,
    ),
    [],
  );
});

test("lists the function of each kind's own family", (): void => {
  const { PRODUCERS } = AutoMovieArchetypeStick;
  assert.equal(PRODUCERS.iceHockey, AutoMovieArchetypeIceHockeyStick.create);
  assert.equal(PRODUCERS.fieldHockey, AutoMovieArchetypeFieldHockeyStick.create);
  assert.equal(PRODUCERS.lacrosse, AutoMovieArchetypeLacrosseCrosse.create);
  assert.equal(PRODUCERS.cricketBat, AutoMovieArchetypeCricketBat.create);
  assert.deepEqual(Object.keys(PRODUCERS), [...AutoMovieArchetypeStick.KINDS]);
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeStick.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeStick.create({ ...inputs[kind], ...dimensions }, 1),
    ),
    [],
  );
});
