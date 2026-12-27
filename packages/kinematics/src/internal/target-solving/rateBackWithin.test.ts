import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { near } from "../test/trial/near";
import { rateBackWithin } from "./rateBackWithin";

const { cubicRange, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;

test.each([[1, 0.5, 2], [0.2, 1e-4, 0.5], [0, 0.3, 0.4], [40, 1e-3, 1.5]])("a cubic that goes %s and turns back just reaches the border %s further on, in %s s", (way, room, seconds): void => {
  const piece: Float64Array = new Float64Array(4);
  writeCubicPiece(piece, 0, seconds, 0, 0, way, -rateBackWithin(way, room, seconds));
  near(cubicRange(piece, 0, 0, seconds).greatest, way + room, 1e-9 * (way + room), "the furthest place");
});

test("nothing turns back at a border, and without one any rate will do", (): void => {
  assert.equal(rateBackWithin(1, 0, 1), 0);
  assert.equal(rateBackWithin(1, Infinity, 1), Infinity);
});
