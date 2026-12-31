import assert from "node:assert/strict";
import { test } from "vitest";

import { declareObjectPart } from "../../object-parts/declareObjectPart";
import { rodBetween } from "../../object-parts/rodBetween";
import { roundVessel } from "../../object-parts/roundVessel";
import { assertTriple } from "../../test/archetypes/assertTriple";
import { readObjects } from "../../test/parts/readObjects";
import { barSolid } from "./barSolid";
import { beamSolid } from "./beamSolid";
import { declareMechanismPart } from "./declareMechanismPart";

test("the compiler spans two ends of solid and hollow stock and a rectangular beam", () => {
  const from = [1, 2, 3] as const;
  const to = [3, 5, 9] as const;
  const weight = { type: "density", kgPerM3: 1000 } as const;
  const rod = rodBetween(0.05, from, to, { matter: "steel", kgPerM3: 1000 });
  const pipe = barSolid("steel", [0.05, 0.03], from, to, { weight });
  const beam = beamSolid("steel", [0.08, 0.04], from, to, { weight });
  for (const piece of [rod, pipe, beam]) {
    assert.equal(piece.shape.type, "strut");
    assert.equal(piece.turn, undefined);
  }
  readObjects({
    rod: declareObjectPart({ pieces: { rod } }),
    pipe: declareMechanismPart({ members: { body: { solids: { pipe } } } }),
    beam: declareMechanismPart({ members: { body: { solids: { beam } } } }),
  }, ({ weigh }) => {
    for (const [id, area] of Object.entries({
      rod: Math.PI * 0.05 ** 2,
      pipe: Math.PI * (0.05 ** 2 - 0.03 ** 2),
      beam: 0.08 * 0.04,
    })) {
      const { centre, mass } = weigh(id);
      assertTriple(centre, [2, 3.5, 6], id);
      assert.ok(Math.abs(mass - 7000 * area) < 1e-8, id + " " + mass);
    }
  });
});

test("the two grips face away from a flared wall and follow its generators", () => {
  const vessel = roundVessel({
    outline: [{ y: 0, radius: 0.05 }, { y: 0.12, radius: 0.1 }],
    wall: 0.003, floor: 0.005, matter: "steel",
  });
  assert.equal(vessel.sites.leftGrip.turn, undefined);
  readObjects({ vessel: declareObjectPart(vessel) }, ({ site }) => {
    for (const id of ["leftGrip", "rightGrip"]) {
      const { at, out, along } = site("vessel", id);
      const side = Math.sign(at[0]);
      assertTriple(at, [side * 0.075, 0.06, 0], id);
      assertTriple(out, [side * 12 / 13, -5 / 13, 0], id);
      assertTriple(along, [-5 / 13, -side * 12 / 13, 0], id);
    }
  });
});
