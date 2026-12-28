import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkArchetypeCase } from "../../../executable/cases/internal/checkArchetypeCase";
import { partReaches } from "../../../executable/cases/internal/partReaches";
import { walletCases } from "../../../executable/cases/walletCases";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWallet } from "./AutoMovieArchetypeWallet";

const { REFERENCE, create } = AutoMovieArchetypeWallet;

describe("AutoMovieArchetypeWallet", (): void => {
  test("rejects the unformed spine even when its nominal width is right", () => {
    const straight = () => ({ ...create(REFERENCE), formings: [] });
    assert.deepEqual(checkArchetypeCase({
      create: straight,
      promises: [partReaches("spineHide", "x", "min", -0.055)],
    }), []);
    const findings = checkArchetypeCase({ ...walletCases["wallet-closed"]!, create: straight });
    assert.equal(findings.length, 2, JSON.stringify(findings));
    assert.ok(findings.some((line) => line.includes("spineHide") && line.includes("-0.0586")));
    assert.ok(findings.some((line) => line.includes("spine lies") && line.includes("-0.0586")));
  });

  for (const [width, projection] of [[0.11, undefined], [0.12, undefined], [0.12, 0.0036], [0.12, 0.005]] as const)
    test(`carries the pinch through the ${projection ?? "default"} spine projection at width ${width}`, () => {
      const { site, reader, model } = prepareArchetype(create({
        ...REFERENCE,
        width,
        foldTravel: 180,
        ...(projection === undefined ? {} : { spineBulge: projection }),
      }), { tables: ["pose", "mesh"] });
      assertNear(site("spine").x, -width / 2 - (projection ?? 0.0036), "closed spine");
      assertNear(site("spine", { foldHinge: [90] }).y, 0, "flattened spine");
      const hide = model.parts.filter(({ id, name }) =>
        id === "spineHide" || name === "spineHide" || id.startsWith('["spineHide",'));
      assert.ok(hide.length, JSON.stringify(model.parts.map(({ id }) => id)));
      for (const angle of [0, 90]) {
        const state = { foldHinge: [angle] };
        const axis = angle === 0 ? "x" : "y";
        let outer = Infinity;
        let edge = Infinity;
        for (const { id } of hide) {
          const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state }));
          for (let i = 0; i < mesh.positions.length; i += 3) {
            const x = mesh.positions[i]!;
            const y = mesh.positions[i + 1]!;
            outer = Math.min(outer, angle === 0 ? x : y);
            // The full-width section immediately above the lower bevel is straight.
            if (angle === 0 && Math.abs(y - (0.00144 + 0.000288)) <= 1e-9)
              edge = Math.min(edge, x);
          }
        }
        if (angle === 0) assertNear(edge, -width / 2, "neutral outer edge");
        assertNear(outer, site("spine", state)[axis], "pinch on the drawn hide");
      }
    });

  test("reports a pocket too narrow for a bank card", (): void => {
    assertArchetypeFault(create({ ...REFERENCE, width: 0.1 }), "A bank card lies across the card pocket.");
  });

  test("reports a hide so thick that no banknote lies in it", (): void => {
    assertArchetypeFault(
      create({ ...REFERENCE, leather: 0.003, pocketWidth: 0.095, pocketDrop: 0.012 }),
      "A banknote lies between the hide and the liner.",
    );
  });
});
