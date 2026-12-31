import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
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
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model(id, root)));

  try {
    const halter = AutoMovieArchetypeHalter.part();
    const packLoad = AutoMovieArchetypePackLoad.part({ leftKg: 14, rightKg: 14 });
    const entries: readonly (readonly [string, IAutoMoviePartUse])[] = [
      ["eq-horse", AutoMovieArchetypePart.use(AutoMovieArchetypeHorse.part({ headAttachment: halter, saddleAttachment: packLoad }))],
      ["eq-brush", AutoMovieArchetypePart.use(AutoMovieArchetypeGroomingBrush.part({ model: "covalliero" }))],
      ["eq-halter", AutoMovieArchetypePart.use(halter)],
      ["eq-hobble", AutoMovieArchetypePart.use(AutoMovieArchetypeHobble.part())],
      ["eq-whip", AutoMovieArchetypePart.use(AutoMovieArchetypeLungeWhip.part())],
      ["eq-pack", AutoMovieArchetypePart.use(packLoad)],
    ];

    for (const [id, root] of entries) {
      requireArchetypeFixture(session.add(AutoMovieArchetypePart.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    assert.equal(changes("eq-brush", AutoMovieArchetypePart.use(AutoMovieArchetypeGroomingBrush.part({ model: "eziGroom" }))), true);
    assert.equal(changes("eq-halter", AutoMovieArchetypePart.use(AutoMovieArchetypeHalter.part({ radius: 0.09 }))), true);
    assert.equal(changes("eq-hobble", AutoMovieArchetypePart.use(AutoMovieArchetypeHobble.part({ strap: 0.42 }))), true);
    assert.equal(changes("eq-whip", AutoMovieArchetypePart.use(AutoMovieArchetypeLungeWhip.part({ shaft: 2.0 }))), true);
    assert.equal(changes("eq-pack", AutoMovieArchetypePart.use(AutoMovieArchetypePackLoad.part({ leftKg: 14, rightKg: null }))), true);
    assert.equal(changes("eq-pack", AutoMovieArchetypePart.use(AutoMovieArchetypePackLoad.part({ leftKg: 14, rightKg: null }))), false);
  } finally {
    session.close();
  }
});

test("keeps mass, places and size of equid and tack parts in high detail", () => {
  const brush = AutoMovieArchetypePart.assemble({
    base: "brush",
    uses: { brush: AutoMovieArchetypePart.use(AutoMovieArchetypeGroomingBrush.part()) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("brush", "base"), top: AutoMovieArchetypePart.ref("brush", "top") },
  });
  assertHighDetailKeeps({
    brush,
    halter: AutoMovieArchetypeHalter.part(),
    hobble: AutoMovieArchetypeHobble.part(),
    whip: AutoMovieArchetypeLungeWhip.part(),
    pack: AutoMovieArchetypePackLoad.part({ leftKg: 12, rightKg: 12 }),
    foal: AutoMovieArchetypeFoal.part(),
    pony: AutoMovieArchetypePony.part(),
  });
});
