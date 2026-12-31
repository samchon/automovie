import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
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
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model(id, root)));

  try {
    const entries: readonly (readonly [string, IAutoMoviePartUse])[] = [
      ["dom-ears", AutoMovieArchetypePart.use(AutoMovieArchetypeQuadrupedEars.part())],
      [
        "dom-equipment",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeQuadrupedEquipment.part({
            yoke: { width: 0.7, radius: 0.04, massKg: 4 },
            pack: { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 },
          }),
        ),
      ],
      ["dom-lead", AutoMovieArchetypePart.use(AutoMovieArchetypeQuadrupedLead.part())],
    ];

    for (const [id, root] of entries) {
      requireArchetypeFixture(session.add(AutoMovieArchetypePart.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    const right = (): IAutoMoviePartUse =>
      AutoMovieArchetypePart.use(AutoMovieArchetypeQuadrupedLead.part({ side: "right", leadLength: 2.0 }));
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

test("holds either lead along the rope as the swivel turns", () => {
  for (const [side, sign] of [["left", 1], ["right", -1]] as const)
    readPart(AutoMovieArchetypeQuadrupedLead.part({ side, leadLength: 2 }), (lead) => {
      lead.stands("leadRing", [sign * 0.085, 0, 0]);
      lead.stands("leadEnd", [sign * 2.085, 0, 0]);
      for (const leadSwivel of [0, 90, 180]) {
        const grip = lead.port("lead", { leadSwivel });
        assertTriple(grip.along, [sign, 0, 0], side);
        assertTriple(grip.at, [sign * 1.685, 0, 0], side);
      }
      assert.ok(Math.abs(lead.weigh().mass - 0.25) < 1e-9);
    });
});

test("carries a yoke hitch and the loads on a connected pack frame", () => {
  const yoke = { width: 0.7, radius: 0.04, hookOpening: 0.06, massKg: 4 };
  const pack = { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 };
  readPart(AutoMovieArchetypeQuadrupedEquipment.part({ yoke }), (frame) =>
    frame.stands("hitch", [0, 0.01, 0.09], [0, 1, 0]),
  );
  readPart(AutoMovieArchetypeQuadrupedEquipment.part({ yoke, pack }), (frame) => {
    frame.stands("hitch", [0, 0.01, 0.405], [0, 1, 0]);
    frame.stands("leftLoad", [0.32, 0, 0], [1, 0, 0]);
    frame.stands("rightLoad", [-0.32, 0, 0], [-1, 0, 0]);
    assert.ok(Math.abs(frame.weigh().mass - 10) < 1e-9);
  });
});
