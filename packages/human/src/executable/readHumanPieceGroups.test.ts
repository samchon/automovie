import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanF1 } from "@automovie/interface";

import { readHumanPieceGroups } from "./readHumanPieceGroups";

function triangle(name: string): IAutoMovieHumanF1.IPiece {
  return {
    name,
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
    diagnostics: [],
  };
}

function replies(): IAutoMovieHumanF1.IPiece[][] {
  return [
    [triangle("mouth.teeth.upper"), triangle("mouth.gum.upper")],
    [triangle("mouth.teeth.lower"), triangle("mouth.gum.lower")],
    [triangle("mouth.tongue")],
    [triangle("eye.globe")],
  ];
}

test("worker arches interleave like serial material assembly without copying geometry", (): void => {
  const input: IAutoMovieHumanF1.IPiece[][] = replies();
  const { mouth, eye }: ReturnType<typeof readHumanPieceGroups> = readHumanPieceGroups(input);
  assert.equal(eye, input[3]![0]);
  assert.deepEqual(mouth.map((piece: IAutoMovieHumanF1.IPiece): string => piece.name), [
    "mouth.teeth.upper", "mouth.teeth.lower",
    "mouth.gum.upper", "mouth.gum.lower", "mouth.tongue",
  ]);
  assert.equal(mouth[2]!.positions, input[0]![1]!.positions);
});

test("a nonempty group can still be too short or too long", (): void => {
  const one: IAutoMovieHumanF1.IPiece = triangle("mouth.teeth.upper");
  assert.throws((): void => { readHumanPieceGroups([[one], [one], [one], [one]]); }, /size/);
  assert.throws((): void => { readHumanPieceGroups(replies().slice(1)); }, /four/);
  for (let i: number = 0; i < 4; ++i) {
    const short: IAutoMovieHumanF1.IPiece[][] = replies();
    short[i]!.pop();
    assert.throws((): void => { readHumanPieceGroups(short); }, /size/);
    const extra: IAutoMovieHumanF1.IPiece[][] = replies();
    extra[i]!.push(one);
    assert.throws((): void => { readHumanPieceGroups(extra); }, /size/);
  }
});

test("reject swapped materials, sparse replies and invalid triangle data", (): void => {
  const swapped: IAutoMovieHumanF1.IPiece[][] = replies();
  swapped[1]!.reverse();
  assert.throws((): void => { readHumanPieceGroups(swapped); }, /mouth.teeth.lower/);
  const sparse: IAutoMovieHumanF1.IPiece[][] = replies();
  sparse[2] = new Array<IAutoMovieHumanF1.IPiece>(1);
  assert.throws((): void => { readHumanPieceGroups(sparse); }, /mouth.tongue/);
  const invalid: IAutoMovieHumanF1.IPiece[][] = replies();
  invalid[3]![0]!.indices[2] = 3;
  assert.throws((): void => { readHumanPieceGroups(invalid); }, /eye.globe/);
  const malformed: IAutoMovieHumanF1.IPiece[][] = replies();
  malformed[0]![0]!.positions[0] = NaN;
  assert.throws((): void => { readHumanPieceGroups(malformed); }, /mouth.teeth.upper/);
});
