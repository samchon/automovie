import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScubaSet } from "./AutoMovieArchetypeScubaSet";

test("declares a scuba set centred on its back plate at reference mass and sites", () => {
  const part = AutoMovieArchetypeScubaSet.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeScubaSet.REFERENCE.mass,
    foot: -0.5 * AutoMovieArchetypeScubaSet.REFERENCE.length,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["hosePort", "regulator", "wear"]);
  return readObjects({ scuba: part }, ({ site }) => {
    assertTriple(site("scuba", "wear").at, [0, 0, -AutoMovieArchetypeScubaSet.REFERENCE.jacketDepth], "wear");
    assertTriple(site("scuba", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("scuba", "hosePort").out, [1, 0, 0], "hosePort out");
  });
});

test("declares a yielding hose when hose matter is given", () => {
  const part = AutoMovieArchetypeScubaSet.part({
    hose: { stretch: 1e4, bend: 1e-2, twist: 1e-2, damping: 0.1, source: "scuba hose" },
  });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeScubaSet.REFERENCE.mass,
    foot: -0.5 * AutoMovieArchetypeScubaSet.REFERENCE.length,
    tolerance: 2e-3,
  });
  assert.ok("hose" in part.uses);
});

test("binds measured cloth to the jacket on the back plate", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "cloth test" };
  const measured = partYields(AutoMovieArchetypeScubaSet.part({ sheet }));
  const panels = ["jacket"];
  const names = new Set(Object.keys(measured).map((key) => key.split(":")[0]));
  assert.deepEqual(names, new Set(panels));
  for (const [key, value] of Object.entries(measured)) {
    assert.equal(value.type, "sheet");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.ok(value.held.length > 0, key);
    assert.equal(value.along, "y");
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeScubaSet.part({}))), []);
});

test("holds the jacket and hose independently and carries only the second stage", () => {
  const cloth = { fabric: { bending: 0.00003, shear: 36 }, source: "cloth test" };
  const tube = { stretch: 1e4, bend: 0.01, twist: 0.01, damping: 0.1, source: "hose test" };
  const sizes = {
    length: 0.68, diameter: 0.2, plateDepth: 0.025, bandWidth: 0.12, bandHeight: 0.06,
    jacketDepth: 0.07, jacketWidth: 0.38, jacketHeight: 0.52, valveHeight: 0.04,
    valveDiameter: 0.034, firstDiameter: 0.08, secondDiameter: 0.068, secondDepth: 0.05,
    hoseDiameter: 0.014, hoseSide: 0.2, mouthSide: 0.12, mouthRise: 0.06, mouthReach: 0.17,
  };
  for (const sheet of [undefined, cloth])
    for (const hose of [undefined, tube]) {
      const params = { ...sizes, sheet, hose };
      const part = AutoMovieArchetypeScubaSet.part({ ...params, kg: 18 });
      const { model, site } = prepareArchetype(AutoMovieArchetypeScubaSet.create({ ...params, mass: 18 }, 1));
      assert.ok(Math.abs(model.properties!.mass - 18) <= 1e-9);
      readObjects({ set: part }, (built) => {
        assert.ok(Math.abs(built.weigh("set").mass - 18) <= 1e-9);
        for (const [name, expected] of [
          ["wear", [0, 0, -0.07]],
          ["hosePort", [0, 0.38, 0.125]],
          ["regulator", [0.12, 0.4, -0.17]],
        ] as const) {
          const at = site(name);
          assertTriple([at.x, at.y, at.z], expected, name);
          assertTriple(built.site("set", name).at, expected, name);
        }
      });
      for (const laws of [model.yields, partYields(part)]) {
        const names = Object.keys(laws).map((id) => id.split(":")[0]).sort();
        assert.deepEqual(names, [...(hose ? ["hose"] : []), ...(sheet ? ["jacket"] : [])]);
        for (const [name, law] of Object.entries(laws)) {
          if (name.startsWith("hose")) {
            assert.equal(law.type, "cord");
            assert.deepEqual(law.matter, hose);
            assert.deepEqual(law.carries?.map((id) => id.split(":")[0]), ["second-stage"]);
          } else {
            assert.equal(law.type, "sheet");
            assert.deepEqual(law.fabric, sheet?.fabric);
            assert.equal(law.source, sheet?.source);
            assert.equal(law.along, "y");
            assert.deepEqual(law.carries ?? [], []);
          }
          assert.equal(law.held.length, 1);
        }
      }
      if (sheet && hose) readPartPieces(part, (extent) => {
        const plate = extent("plate");
        assertTriple([plate.x.size, plate.y.size, plate.z.size], [0.12, 0.06, 0.075], "plate");
        assertTriple([extent("valve").x.size, extent("first-stage").x.size,
          extent("second-stage").z.size], [0.034, 0.08, 0.05], "stages");
        assert.ok(Math.abs(extent("hose").x.high - 0.207) <= 1e-6);
      });
    }
});
