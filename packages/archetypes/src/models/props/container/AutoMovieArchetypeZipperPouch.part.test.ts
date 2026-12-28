import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeZipperPouch as ZipperPouch } from "./AutoMovieArchetypeZipperPouch";

test("parts a pouch's lips one pair after the other behind its tab", () => {
  assertObjectPart(ZipperPouch.part(), { kg: 0.06, size: [0.21, undefined, 0.1] });
  readObjects({ pouch: ZipperPouch.part() }, ({ compiler, site }) => {
    const lips = [1, 2, 3, 4].map((index) => `frontLip${index}`);
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("pouch", {
        ports: [],
        controls: ["zipper", "backLip2", ...lips],
      }),
    );
    const angles = (zipper: number): readonly number[] => {
      const { values } = requireArchetypeFixture(reader.pose({ zipper }));
      assert.equal(values["backLip2"], values["frontLip2"]);
      return lips.map((lip) => values[lip]!);
    };
    // A lip is 39 mm wide. The tab's rear face has passed the first one after 55 mm, and 20 mm
    // later that lip has opened its 66 degrees.
    const check = (zipper: number, expected: readonly number[]): void =>
      angles(zipper).forEach((angle, index) =>
        assert.ok(Math.abs(angle - expected[index]!) <= 1e-6, `lip ${index + 1} at ${zipper}`),
      );
    check(0, [0, 0, 0, 0]);
    check(0.055, [0, 0, 0, 0]);
    check(0.065, [33, 0, 0, 0]);
    check(0.104, [66, 33, 0, 0]);
    check(0.18, [66, 66, 66, (8 / 20) * 66]);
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
