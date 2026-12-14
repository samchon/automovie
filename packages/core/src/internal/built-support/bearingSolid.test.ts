import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementBounds,
} from "@automovie/interface";

import { bearingSolid } from "./bearingSolid";

const box = (minX: number, maxX: number, minY: number, maxY: number, minZ: number = 0, maxZ: number = 1) => ({
  min: { x: minX, y: minY, z: minZ },
  max: { x: maxX, y: maxY, z: maxZ },
});

describe("bearingSolid", (): void => {
  const shelfBoard = box(0, 2, 0.8, 0.85);
  const tallBackPanel = box(0, 2, 0, 2.0, 0.9, 1.0);
  const shelfBody: IAutoMovieBuiltPlacementBody = {
    bounds: { ...box(0, 2, 0, 2.0), basis: "element-geometry-bounds" },
    solids: [tallBackPanel, shelfBoard],
  };

  test("picks the overlapping solid whose top is nearest the subject's underside rather than the tallest part", (): void => {
    const book: IAutoMovieBuiltPlacementBounds = {
      ...box(0.5, 1.0, 0.85, 1.05, 0.2, 0.95),
      basis: "element-geometry-bounds",
    };
    // Both solids overlap the book's XZ footprint [0.2, 0.95], but shelfBoard.max.y (0.85) matches book.min.y (0.85)!
    assert.equal(bearingSolid(shelfBody, book), shelfBoard);
  });

  test("returns the first solid when over none of a multi-solid body and body.bounds for null subject or single solid", (): void => {
    const offShelf: IAutoMovieBuiltPlacementBounds = {
      ...box(5, 6, 0.85, 1.05),
      basis: "element-geometry-bounds",
    };
    assert.equal(bearingSolid(shelfBody, offShelf), tallBackPanel);
    assert.equal(bearingSolid(shelfBody, null), shelfBody.bounds);
    assert.equal(
      bearingSolid({ bounds: shelfBody.bounds, solids: [shelfBoard] }, offShelf),
      shelfBody.bounds,
    );
  });
});
