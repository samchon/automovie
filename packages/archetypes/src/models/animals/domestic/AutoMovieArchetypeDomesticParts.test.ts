import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEars } from "./AutoMovieArchetypeQuadrupedEars";
import { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";

test("registers domestic quadruped and equipment part assemblies with distinct species proportions", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model(id, root)));

  try {
    const ears = AutoMovieArchetypeQuadrupedEars.part();
    const lead = AutoMovieArchetypeQuadrupedLead.part();
    const equipment = AutoMovieArchetypeQuadrupedEquipment.part({
      yoke: { width: 0.7, radius: 0.04, massKg: 4 },
      pack: { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 },
    });

    const entries: readonly (readonly [string, IAutoMoviePartUse])[] = [
      ["dom-cat", A.use(AutoMovieArchetypeCat.part())],
      ["dom-dog", A.use(AutoMovieArchetypeDog.part({ cohort: "sled", neckAttachment: lead }))],
      ["dom-donkey", A.use(AutoMovieArchetypeDonkey.part())],
      ["dom-mule", A.use(AutoMovieArchetypeMule.part())],
      ["dom-ox", A.use(AutoMovieArchetypeOx.part({ horns: true, saddleAttachment: equipment }))],
      ["dom-quadruped", A.use(AutoMovieArchetypeQuadruped.part({ kind: "horse" }))],
      ["dom-body", A.use(AutoMovieArchetypeQuadrupedBody.part({ withersHeight: 1.5, girth: 1.8, massKg: 450, ears }))],
      ["dom-ears", A.use(ears)],
      ["dom-equipment", A.use(equipment)],
      ["dom-lead", A.use(lead)],
    ];

    for (const [id, root] of entries) {
      requireArchetypeFixture(session.add(A.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    // Species switches, polled vs horned ox, dog cohorts, and independent side sizing all register distinctly.
    assert.equal(changes("dom-ox", A.use(AutoMovieArchetypeOx.part({ horns: false }))), true);
    assert.equal(changes("dom-dog", A.use(AutoMovieArchetypeDog.part({ cohort: "pet", massKg: 18 }))), true);
    assert.equal(changes("dom-cat", A.use(AutoMovieArchetypeCat.part({ massKg: 6.2 }))), true);
    assert.equal(changes("dom-donkey", A.use(AutoMovieArchetypeDonkey.part({ earLength: 0.34 }))), true);
    assert.equal(changes("dom-mule", A.use(AutoMovieArchetypeMule.part({ massKg: 420 }))), true);
    assert.equal(changes("dom-quadruped", A.use(AutoMovieArchetypeQuadruped.part({ kind: "deer" }))), true);
    assert.equal(changes("dom-lead", A.use(AutoMovieArchetypeQuadrupedLead.part({ side: "right", leadLength: 2.0 }))), true);
    assert.equal(changes("dom-lead", A.use(AutoMovieArchetypeQuadrupedLead.part({ side: "right", leadLength: 2.0 }))), false);
  } finally {
    session.close();
  }
});
