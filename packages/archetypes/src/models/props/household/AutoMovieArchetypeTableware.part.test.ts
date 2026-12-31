import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";

// Sizes and masses of the makers. A round rim is drawn by a polygon.
test.each([
  [{}, 0.77, [undefined, 0.03, undefined]],
  [{ model: "sidePlate" }, 0.41, [undefined, 0.02, undefined]],
  [{ model: "joyn27" }, 0.71, [undefined, 0.025, undefined]],
  [{ model: "sunnyDay27" }, 0.59, [undefined, 0.028, undefined]],
  [{ kind: "platter" }, 0.52, [0.27, 0.03, 0.15]],
  [{ kind: "platter", model: "loft34" }, 0.965, [0.338, 0.031, 0.24]],
  [{ kind: "platter", model: "midas33" }, 0.78, [0.332, 0.038, 0.212]],
  [{ kind: "saucer" }, 0.106, [undefined, 0.014, undefined]],
] as const)("stands the tableware %j at its size and mass", (params, kg, size) =>
  assertObjectPart(AutoMovieArchetypeTableware.part(params), { kg, size }),
);

test("takes a plate of its own size on the floor of a plate", () =>
  readObjects({ plate: AutoMovieArchetypeTableware.part() }, ({ compiler, site }) => {
    const rig = compiler.model.product(
      { type: "reference", target: "part-model", id: "plate" },
      { type: "statedRig" },
    );
    assert.ok(rig.success);
    const radiusOf = (id: string): number => {
      const surface = rig.value?.sites?.find((one) => one.id === id)?.surface;
      assert.ok(surface?.type === "patch", id);
      return Math.max(...surface.outline.map(({ x, z }) => Math.hypot(x, z)));
    };
    // The foot takes 0.6 of the 27 cm.
    assert.ok(Math.abs(radiusOf("underside") - 0.081) <= 1e-9);
    assert.ok(radiusOf("top") >= radiusOf("underside") - 1e-9, "the floor is too narrow");
    assertTriple(site("plate", "top").at, [0, 0.004, 0], "floor");
  }));

test("holds a dish by both ends of its rim", () =>
  readObjects({ platter: AutoMovieArchetypeTableware.part({ kind: "platter" }) }, ({ site }) => {
    for (const [name, side] of [
      ["leftEdge", 1],
      ["rightEdge", -1],
    ] as const) {
      const { at, out, along } = site("platter", name);
      assertTriple(at, [side * (0.135 - 0.002), 0.028, 0], name);
      assertTriple(out, [0, 1, 0], `${name} from above`);
      assertTriple(along, [0, 0, side], `${name} along the rim`);
    }
  }));

test("weighs an author's own bowl-like dish by its matter", () =>
  readObjects(
    {
      steep: AutoMovieArchetypeTableware.part({
        diameter: 0.2,
        height: 0.05,
        foot: 0.12,
        thickness: 0.005,
        matter: "steel",
      }),
    },
    ({ weigh }) => {
      const frustum = (low: number, high: number, rise: number): number =>
        (Math.PI * rise * (low * low + low * high + high * high)) / 3;
      // The wall is 5 mm thick seen from above, and it leans by 4 mm over the floor's 5 mm.
      assertRoundMass(
        weigh("steep").mass,
        7850 * (frustum(0.06, 0.1, 0.05) - frustum(0.059, 0.095, 0.045)),
      );
    },
  ));

test.each([[0.22, 0.1], [0.2, 0.1], [0.22, 0.12]])(
  "changes the two spans of a platter foot independently at %s by %s m",
  (footLength, footWidth) => {
    const platter = AutoMovieArchetypeTableware.part({ kind: "platter", footLength, footWidth, thickness: 0.004 });
    readPartPieces(platter, (extent) => {
      const floor = extent("floor");
      assertTriple([floor.x.size, floor.y.size, floor.z.size], [footLength, 0.004, footWidth], "floor");
    });
    readObjects({ platter }, ({ site }) => {
      assertTriple(site("platter", "top").at, [0, 0.004, 0], "top");
      assertTriple(site("platter", "underside").at, [0, 0, 0], "foot");
      assertTriple(site("platter", "leftEdge").at, [0.133, 0.028, 0], "unchanged rim");
    });
  },
);
