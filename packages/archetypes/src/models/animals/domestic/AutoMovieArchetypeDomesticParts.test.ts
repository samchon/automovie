import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadrupedEars } from "./AutoMovieArchetypeQuadrupedEars";
import { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";

test("registers loose quadruped equipment as part assemblies", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model(id, root)));

  try {
    const entries: readonly (readonly [string, IAutoMoviePartUse])[] = [
      ["dom-ears", A.use(AutoMovieArchetypeQuadrupedEars.part())],
      [
        "dom-equipment",
        A.use(
          AutoMovieArchetypeQuadrupedEquipment.part({
            yoke: { width: 0.7, radius: 0.04, massKg: 4 },
            pack: { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 },
          }),
        ),
      ],
      ["dom-lead", A.use(AutoMovieArchetypeQuadrupedLead.part())],
    ];

    for (const [id, root] of entries) {
      requireArchetypeFixture(session.add(A.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    const right = (): IAutoMoviePartUse =>
      A.use(AutoMovieArchetypeQuadrupedLead.part({ side: "right", leadLength: 2.0 }));
    assert.equal(changes("dom-lead", right()), true);
    assert.equal(changes("dom-lead", right()), false);
  } finally {
    session.close();
  }
});

test("keeps mass, places and size of domestic quadruped and equipment parts in high detail", () =>
  assertHighDetailKeeps({
    ears: AutoMovieArchetypeQuadrupedEars.part(),
    equipment: AutoMovieArchetypeQuadrupedEquipment.part({
      yoke: { width: 0.7, radius: 0.04, massKg: 4 },
      pack: { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 },
    }),
    lead: AutoMovieArchetypeQuadrupedLead.part(),
    cat: AutoMovieArchetypeCat.part(),
    donkey: AutoMovieArchetypeDonkey.part(),
    mule: AutoMovieArchetypeMule.part(),
    ox: AutoMovieArchetypeOx.part(),
  }));
