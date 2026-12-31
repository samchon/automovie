import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeGlove } from "./AutoMovieArchetypeGlove";

test("A fielder can close four named finger stalls over a four strap web", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeGlove.part({
      kind: "fielder", hand: "left", length: 0.32, width: 0.2, thickness: 0.08,
      middleLength: 0.3, ringLength: 0.28, littleLength: 0.24, thumbLength: 0.21,
      webTop: 0.12, webBottom: 0.09, webDepth: 0.12, webThickness: 0.003,
      webGap: 0.002, heelLength: 0.06, thumbWidth: 0.05, fingerRoot: 0.17,
      tipLength: 0.02, tipShare: 0.6, corner: 0.008, leather: 0.004,
      strapWidth: 0.04, backOpening: 0.05, pocketWidth: 0.096, pocketLength: 0.11,
      foldAngle: 155, webStraps: 4,
      stalls: [
        { id: "first", length: "length" }, { id: "second", length: "middleLength" },
        { id: "third", length: "ringLength" }, { id: "fourth", length: "littleLength" },
      ],
      massKg: 0.64,
      colors: { leather: "#125368", web: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.64, "whole mass");
    for (const [member, color] of [
      ["palm/glove", "#125368"],
      ["thumbPalm", "#125368"],
      ["firstTip", "#125368"],
      ["web0", "#235391"],
      ["web1", "#235391"],
      ["web2", "#235391"],
      ["web3", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("hand", [0, 0.02, -0.16]);
      reader.stands("pocket", [0.052, 0.04, -0.045]);
    });
    const pocket = product.sites!.find(({ id }) => id === "pocket")?.surface;
    assert.ok(pocket?.type === "patch");
    assert.equal(pocket.outline.length, 4);
    for (const { x, z } of pocket.outline) {
      assertNear(Math.abs(x), 0.048, "pocket half width");
      assertNear(Math.abs(z), 0.055, "pocket half depth");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("firstTip").z.size, 0.02, "firstTip z size");
      assertNear(piece("firstTip").z.high, 0.16, "firstTip z high");
      assertNear(piece("secondTip").z.high, 0.14, "secondTip z high");
      assertNear(piece("thirdTip").z.high, 0.12, "thirdTip z high");
      assertNear(piece("fourthTip").z.high, 0.08, "fourthTip z high");
      assertNear(piece("strap").z.size, 0.04, "strap z size");
      assertNear(piece("back").z.size, 0.08, "back z size");
      assertNear(piece("outerEdge").x.size, 0.004, "outerEdge x size");
      assertNear(piece("thumbPalm").x.size, 0.14, "thumbPalm x size");
      assertNear(piece("thumbPalm").z.size, 0.06, "thumbPalm z size");
      assertNear(piece("web0").y.size, 0.003, "web0 y size");
      assertNear(piece("web0").z.high, -0.071, "web0 z high");
      assertNear(piece("web3").z.high, 0.019, "web3 z high");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("firstTip");
      for (const [x, y, z] of [
        [0.09, 0.0272, 0.16],
        [0.0852, 0.032, 0.16],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
    assert.equal(Object.keys(product.solids!).filter((id) => /web\d/.test(id)).length, 4);
    readPartPieces(part, (_, points) => {
      const end = points("thumbTip").filter(([, y]) => Math.abs(y - 0.032) < 1e-6);
      assert.ok(end.length > 0);
      // The web widens by 30 mm over 120 mm. The thumb follows that slope.
      for (const [x, , z] of end)
        assert.ok(Math.abs(((x - 0.19) + 4 * (z + 0.1)) / Math.sqrt(17) - 0.15) < 1e-6);
    });
    readPart(part, (reader) => {
      reader.port("hand", { fold: 0 });
      reader.port("hand", { fold: 155 });
      reader.refuses({ fold: -1 }, { fold: 156 });
    });
    for (const webStraps of [0, 1]) {
      const glove = readPartProducts(compiler, AutoMovieArchetypeGlove.part({ webStraps, massKg: 0.64 }));
      assert.deepEqual(glove.errors, []);
      const straps = Object.keys(glove.solids!).filter((id) => /web\d/.test(id));
      assert.equal(straps.length, webStraps);
      if (webStraps === 1) assert.ok(straps[0]!.includes("web0"));
      assert.ok(glove.sites!.some(({ id }) => id === "pocket"));
      assert.ok(Object.hasOwn(glove.controls!, "fold"));
      assertNear(glove.weight!.mass, 0.64, "glove mass");
    }
    for (const webStraps of [-1, 1.5]) {
      const broken = AutoMovieArchetypeGlove.part({ webStraps });
      const result = compiler.model.compile(AutoMovieArchetypePart.model("invalid", AutoMovieArchetypePart.use(broken)));
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ kind, segments, value }) =>
        kind === "range" && segments.at(-1) === "webStraps" && value === webStraps,
      ), JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
});
