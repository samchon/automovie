import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeZipperPouch } from "./AutoMovieArchetypeZipperPouch";

test("holds only the four measured pouch panels between the base and the mouth", () => {
  const sheet = { fabric: { bending: 0.000015, damping: 0.05 }, source: "panel test" };
  assertObjectPart(AutoMovieArchetypeZipperPouch.part({ sheet }), { kg: 0.06, size: [0.21, undefined, 0.1] });
  for (const cloth of [sheet, undefined]) {
    const part = AutoMovieArchetypeZipperPouch.part({ sheet: cloth });
    const result = AutoMovieGeometryModel.assemblePart({ id: "pouch", root: { part } });
    assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
    const yields = Object.values(result.value.model.yields);
    assert.equal(yields.length, cloth === undefined ? 0 : 4);
    for (const panel of yields) {
      assert.equal(panel.type, "sheet");
      assert.deepEqual(panel.fabric, sheet.fabric);
      assert.equal(panel.source, sheet.source);
      assert.equal(panel.along, "y");
      assert.equal(new Set(panel.held).size, 4);
    }
    assert.ok(Math.abs(result.value.model.properties!.mass - 0.06) < 1e-9);
  }
});

test("parts a pouch's lips one pair after the other behind its tab", () => {
  assertObjectPart(AutoMovieArchetypeZipperPouch.part(), { kg: 0.06, size: [0.21, undefined, 0.1] });
  readObjects({ pouch: AutoMovieArchetypeZipperPouch.part() }, ({ compiler, site }) => {
    const lips = [1, 2, 3, 4].map((index) => `frontLip${index}`);
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("pouch", {
        ports: [],
        controls: ["zipper", "backLip2", ...lips],
      }),
    );
    const angles = (zipper: number): readonly number[] => {
      const { values } = requireArchetypeFixture(reader.pose({ zipper }));
      assert.ok(Math.abs(values["backLip2"]! - values["frontLip2"]!) <= 1e-9);
      return lips.map((lip) => values[lip]!);
    };
    // A lip is 39 mm wide. The tab's rear face has passed the first one after 55 mm, and 20 mm
    // later that lip has opened its 66 degrees.
    const check = (zipper: number, expected: readonly number[]): void =>
      angles(zipper).forEach((angle, index) =>
        assert.ok(
          Math.abs(angle - expected[index]!) <= 1e-6,
          `lip ${index + 1} at ${zipper}: got ${angle}, expected ${expected[index]}`,
        ),
      );
    check(0, [0, 0, 0, 0]);
    check(0.055, [0, 0, 0, 0]);
    check(0.065, [33, 0, 0, 0]);
    check(0.104, [66, 33, 0, 0]);
    check(0.18, [66, 66, 66, 66]);
    reader.close();

    // Thumb and finger pinch the 3 mm tab from above and below wherever it is.
    for (const zipper of [0, 0.18]) {
      const thumb = site("pouch", "thumb", { zipper });
      const index = site("pouch", "index", { zipper });
      assert.ok(Math.abs(thumb.at[0] - (zipper - 0.09)) <= 1e-9);
      assertTriple(index.at, [thumb.at[0], thumb.at[1] - 0.003, thumb.at[2]], "finger");
      assertTriple(index.out, [0, -1, 0], "finger's way");
    }
  });
});

test("accepts fixed size record with top-level overrides taking precedence", () => {
  const fromFixed = AutoMovieArchetypeZipperPouch.part({
    fixed: { width: 0.3, depth: 0.12, height: 0.2, travel: 0.27, mass: 0.14 },
  });
  assertObjectPart(fromFixed, { kg: 0.14, size: [0.3, undefined, 0.12], tolerance: 1e-3 });
  const overridden = AutoMovieArchetypeZipperPouch.part({
    fixed: { width: 0.3, depth: 0.12, height: 0.2, travel: 0.31, mass: 0.14 },
    width: 0.34,
    kg: 0.18,
  });
  assertObjectPart(overridden, { kg: 0.18, size: [0.34, undefined, 0.12], tolerance: 1e-3 });
});
