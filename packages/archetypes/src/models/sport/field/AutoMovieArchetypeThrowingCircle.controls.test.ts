import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeThrowingCircle } from "./AutoMovieArchetypeThrowingCircle";

test("changes the rim, stop and sector independently of the runway", () => {
  const part = AutoMovieArchetypeThrowingCircle.part({
    event: "shot", runway: false, stopBoard: true, diameter: 2.2, sunk: 0.018, rim: 0.012,
    stopSpan: 60, stopWidth: 0.14, stopHeight: 0.095, sectorNear: 1.5,
    sector: 60, sectorLength: 6, lineLength: 0.8, line: 0.06, lineHeight: 0.01,
    tape: 0.003, massKg: 9,
    colors: { paint: "#124563", floor: "#224564" },
  });
  const runway = AutoMovieArchetypeThrowingCircle.part({
    event: "javelin", runway: true, stopBoard: false, width: 6, radius: 5, length: 30,
    lineLength: 0.7, lineHeight: 0.008, arcWidth: 0.09, colors: { runway: "#321456" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const track = readPartProducts(compiler, runway);
    assert.deepEqual(track.errors, []);
    assertPieceColors(track, { runway: "#321456" });
    assertTriple(track.ports!.arc!.xyz, [0, 0.008, 0], "arc");
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 9, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      rim: "#124563",
      leftLine: "#124563",
      circle: "#224564",
    });
    assertTriple(product.ports!.circle!.xyz, [0, 0.01, 0], "circle");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const circle = extent("circle");
    assertTriple([circle.x.size, circle.y.size, circle.z.size], [2.2, 0.01, 2.2], "circle");
    const leftLine = extent("leftLine");
    assertTriple([leftLine.x.size, leftLine.y.size, leftLine.z.size], [0.812, 0.028, 0.06], "leftLine");
    const stopFoot = extent("stopFoot");
    assertTriple([stopFoot.x.size, stopFoot.y.size, stopFoot.z.size], [1.1, 0.028, 0.128], "stopFoot");
    assertNear(extent("stopBoard").y.high, 0.105, "stop crest");
    const tape = extent("leftSectorLine");
    assertNear(tape.y.size, 0.003, "tape");
    assertNear(tape.x.low, 0.75, "start of sector");
  });
  readPartPieces(runway, (extent) => {
    assertNear(extent("runway").z.low, -30, "back of runway");
    assertNear(extent("leftEndLine").x.size, 0.7, "end line");
    assertNear(extent("leftEndLine").z.low, -1, "arc meets the runway");
    assertNear(extent("runway").x.size, 6, "track");
    assertNear(extent("leftEndLine").z.size, 0.09, "arc width");
    assert.throws(() => extent("stopBoard"), /no solid/u);
  });
});
