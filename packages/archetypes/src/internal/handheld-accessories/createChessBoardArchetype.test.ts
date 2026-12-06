import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createChessBoardArchetype } from "./createChessBoardArchetype";

/** FIDE section 3.3: a square 5 to 6 cm on its side. */
const FIDE_SQUARE: readonly [number, number] = [0.05, 0.06];

describe("createChessBoardArchetype", (): void => {
  test("centres 64 sockets on the top face, one FIDE square apart, a1 at -X -Z and h8 at +X +Z", (): void => {
    const board = createChessBoardArchetype();
    const top: number = archetypeExtent(board, "y").high;
    const a1 = board.affordance("a1").frame.translation;
    const b1 = board.affordance("b1").frame.translation;
    const a2 = board.affordance("a2").frame.translation;
    const h8 = board.affordance("h8").frame.translation;
    const square: number = b1.x - a1.x;
    assert.ok(square >= FIDE_SQUARE[0] && square <= FIDE_SQUARE[1], `square ${square}`);
    assert.ok(Math.abs(a2.z - a1.z - square) <= 1e-12 && Math.abs(a2.x - a1.x) <= 1e-12);
    assert.ok(Math.abs(h8.x + a1.x) <= 1e-12 && Math.abs(h8.z + a1.z) <= 1e-12, "the grid is centred");
    assert.ok(Math.abs(h8.x - a1.x - 7 * square) <= 1e-12);
    const sockets = board.affordances.filter((affordance): boolean => /^[a-h][1-8]$/.test(affordance.id));
    assert.equal(sockets.length, 64);
    for (const socket of sockets) assert.ok(Math.abs(socket.frame.translation.y - top) <= 1e-12, socket.id);
  });

  test("lays the playing surface over the whole board, the squares inside it", (): void => {
    const board = createChessBoardArchetype({ id: "board" });
    const x = archetypeExtent(board, "x");
    const surface = board.affordance("top");
    assert.ok(Math.abs((surface.width ?? 0) - x.size) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(board, "z").size - x.size) <= 1e-12, "square board");
    const corner: number = board.affordance("h8").frame.translation.x;
    const square: number = board.affordance("b1").frame.translation.x - board.affordance("a1").frame.translation.x;
    assert.ok(corner + square / 2 < x.high, "a border rings the squares");
  });
});
