import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageWeaponProp as Weapon } from "./AutoMovieArchetypeStageWeaponProp";

test.each(Weapon.KINDS)(
  "stands a %s padded shafted weapon at its reference height and mass",
  (kind) => {
    const ref = Weapon.REFERENCE[kind];
    const part = Weapon.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.height, undefined],
      tolerance: 2e-3,
    });
  },
);

test("exposes halberd edge and rear, sideBlade sideEdge, and hinged flail links", () => {
  const halberd = Weapon.part({ kind: "halberd" });
  assert.deepEqual(Object.keys(halberd.sites!).sort(), ["edge", "grip", "rear", "tip"]);

  const sideBlade = Weapon.part({ kind: "sideBlade" });
  assert.ok("sideEdge" in sideBlade.sites!);

  const flail = Weapon.part({ kind: "linked" });
  assert.deepEqual(Object.keys(flail.sites!).sort(), ["end", "grip"]);
  return readObjects({ flail }, ({ site }) => {
    const rest = site("flail", "end").at;
    assertTriple(rest, [0, Weapon.REFERENCE.linked.height, 0], "flail rest");
    const bent = site("flail", "end", { link: 90 }).at;
    assert.ok(Math.abs(bent[0] - rest[0]) > 0.2, "link hinge swings the ball");
  });
});
