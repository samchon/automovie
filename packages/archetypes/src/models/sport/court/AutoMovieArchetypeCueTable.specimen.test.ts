import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCueTable } from "./AutoMovieArchetypeCueTable";

test("The rail noses, cloth and pocket bags follow the stated bed", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeCueTable.part({
      width: 1.3, length: 2.6, height: 0.8, nose: 0.6, ballDiameter: 0.06,
      rail: 0.12, mouth: 0.14 * Math.SQRT2, sideMouth: 0.16, bedDepth: 0.1,
      pocket: 0.08, bagWall: 0.005, bagDepth: 0.17,
      massKg: 310,
      colors: { cabinet: "#125368", bags: "#235391", cloth: "#345414", rails: "#455437" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 310, "whole mass");
    for (const [member, color] of [
      ["cabinet", "#125368"],
      ["leftPocketBagFloor", "#235391"],
      ["rightPocketBagFloor", "#235391"],
      ["bedCenter", "#345414"],
      ["railHead", "#455437"],
      ["railFoot", "#455437"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("top", [0, 0.8, 0]);
      reader.stands("headRail", [0, 0.836, -1.3]);
      reader.stands("headLeftPocket", [0.58, 0.8, -1.23]);
      reader.stands("leftPocket", [0.65, 0.8, 0]);
    });
    const headRail = product.sites!.find(({ id }) => id === "headRail");
    assert.ok(headRail?.surface?.type === "line");
    assertNear(headRail.surface.points[1]!.x - headRail.surface.points[0]!.x, 1.02, "headRail length");
    assertNear(headRail.surface.radius, 0.03, "headRail radius");
    const leftRail = product.sites!.find(({ id }) => id === "leftRail");
    assert.ok(leftRail?.surface?.type === "line");
    assertNear(leftRail.surface.points[1]!.x - leftRail.surface.points[0]!.x, 1.08, "leftRail length");
    assertNear(leftRail.surface.radius, 0.03, "leftRail radius");
    readPartPieces(part, (piece) => {
      assertNear(piece("railHead").z.size, 0.12, "railHead z size");
      assertNear(piece("leftPocketBagFloor").y.low, 0.53, "leftPocketBagFloor y low");
      assertNear(piece("leftPocketBagFloor").y.high, 0.535, "leftPocketBagFloor y high");
      assertNear(piece("leftPocketBagFloor").x.size, 0.16, "leftPocketBagFloor x size");
    });
  } finally {
    compiler.close();
  }
});
