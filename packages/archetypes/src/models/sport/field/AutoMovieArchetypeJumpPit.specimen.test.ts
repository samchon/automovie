import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeJumpPit } from "./AutoMovieArchetypeJumpPit";

test("The board and compressible sand have separate depths below takeoff", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pressed = {
      area: 0.01, rows: [{ force: 75, depth: 0.003 }, { force: 150, depth: 0.006 }],
      greatest: 0.008,
    };
    const part = AutoMovieArchetypeJumpPit.part({
      kind: "longJump", boardLength: 1.3, boardWidth: 0.24, boardDepth: 0.12,
      gap: 2, reach: 11, width: 3, sandDepth: 0.34, pressed,
      colors: { board: "#125368", sand: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    for (const [member, color] of [
      ["pit/board", "#125368"],
      ["pit/sand", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("board").x.size, 1.3, "board x size");
      assertNear(piece("board").z.low, -0.24, "board z low");
      assertNear(piece("board").z.high, 0, "board z high");
      assertNear(piece("board").y.low, -0.12, "board y low");
      assertNear(piece("sand").y.low, -0.34, "sand y low");
      assertNear(piece("sand").y.high, 0, "sand y high");
      assertNear(piece("sand").z.low, 2, "sand z low");
      assertNear(piece("sand").z.high, 11, "sand z high");
      assertNear(piece("sand").x.size, 3, "sand x size");
    });
    assert.deepEqual(product.rig!.materials!.find(({ id }) => id === "sand")?.pressed, pressed);
  } finally {
    compiler.close();
  }
});
