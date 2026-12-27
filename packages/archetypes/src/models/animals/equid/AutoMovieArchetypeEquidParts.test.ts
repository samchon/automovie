import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { AutoMovieArchetypeFoal } from "./AutoMovieArchetypeFoal";
import { AutoMovieArchetypeGroomingBrush } from "./AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeHalter } from "./AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHobble } from "./AutoMovieArchetypeHobble";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";
import { AutoMovieArchetypeLungeWhip } from "./AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypePackLoad } from "./AutoMovieArchetypePackLoad";
import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";

test("registers equid species and tack part assemblies with independent load and headgear mounting", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model(id, root)));

  try {
    const halter = AutoMovieArchetypeHalter.part();
    const packLoad = AutoMovieArchetypePackLoad.part({ leftKg: 14, rightKg: 14 });
    const entries: readonly (readonly [string, IAutoMoviePartUse])[] = [
      ["eq-equid", A.use(AutoMovieArchetypeEquid.part())],
      ["eq-horse", A.use(AutoMovieArchetypeHorse.part({ headAttachment: halter, saddleAttachment: packLoad }))],
      ["eq-pony", A.use(AutoMovieArchetypePony.part())],
      ["eq-foal", A.use(AutoMovieArchetypeFoal.part())],
      ["eq-brush", A.use(AutoMovieArchetypeGroomingBrush.part({ model: "covalliero" }))],
      ["eq-halter", A.use(halter)],
      ["eq-hobble", A.use(AutoMovieArchetypeHobble.part())],
      ["eq-whip", A.use(AutoMovieArchetypeLungeWhip.part())],
      ["eq-pack", A.use(packLoad)],
    ];

    for (const [id, root] of entries) {
      requireArchetypeFixture(session.add(A.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    // Two differently sized equids stay independent when one is updated.
    assert.equal(changes("eq-horse", A.use(AutoMovieArchetypeHorse.part({ withersHeight: 1.82 }))), true);
    assert.equal(changes("eq-pony", A.use(AutoMovieArchetypePony.part())), false);
    assert.equal(changes("eq-foal", A.use(AutoMovieArchetypeFoal.part({ massKg: 58 }))), true);
    assert.equal(changes("eq-brush", A.use(AutoMovieArchetypeGroomingBrush.part({ model: "eziGroom" }))), true);
    assert.equal(changes("eq-halter", A.use(AutoMovieArchetypeHalter.part({ radius: 0.09 }))), true);
    assert.equal(changes("eq-hobble", A.use(AutoMovieArchetypeHobble.part({ strap: 0.42 }))), true);
    assert.equal(changes("eq-whip", A.use(AutoMovieArchetypeLungeWhip.part({ shaft: 2.0 }))), true);
    assert.equal(changes("eq-pack", A.use(AutoMovieArchetypePackLoad.part({ leftKg: 14, rightKg: null }))), true);
    assert.equal(changes("eq-pack", A.use(AutoMovieArchetypePackLoad.part({ leftKg: 14, rightKg: null }))), false);
  } finally {
    session.close();
  }
});
