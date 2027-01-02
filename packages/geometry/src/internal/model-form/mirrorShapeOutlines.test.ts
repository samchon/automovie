import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapePattern,
  IAutoMovieModelShapeSheet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { mirrorShapeOutlines } from "./mirrorShapeOutlines";

describe("mirrorShapeOutlines", (): void => {
  test("expands extrusion outer and hole mirrors and preserves shapes without mirrors", (): void => {
    const plain: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      depth: 0.01,
      outer: [
        { x: 0, y: 0 },
        { x: 0.1, y: 0 },
        { x: 0.1, y: 0.1 },
        { x: 0, y: 0.1 },
      ],
    };
    assert.equal(mirrorShapeOutlines(plain), plain);

    const mirrored: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      depth: 0.01,
      outer: [
        { x: 0, y: 0 },
        { x: 0.1, y: 0.05 },
        { x: 0, y: 0.1 },
        { across: "x" },
      ],
      holes: [
        [
          { x: 0, y: 0.03 },
          { x: 0.02, y: 0.05 },
          { x: 0, y: 0.07 },
          { across: "x" },
        ],
      ],
    };
    const expanded: IAutoMovieModelShapeExtrusion = mirrorShapeOutlines(mirrored);
    assert.deepEqual(expanded.outer, [
      { x: 0, y: 0 },
      { x: 0.1, y: 0.05 },
      { x: 0, y: 0.1 },
      { x: -0.1, y: 0.05 },
    ]);
    assert.deepEqual(expanded.holes, [
      [
        { x: 0, y: 0.03 },
        { x: 0.02, y: 0.05 },
        { x: 0, y: 0.07 },
        { x: -0.02, y: 0.05 },
      ],
    ]);
  });

  test("expands sheet and pattern outlines", (): void => {
    const sheet: IAutoMovieModelShapeSheet = {
      type: "sheet",
      outline: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
        { across: "x" },
      ],
    };
    assert.deepEqual(mirrorShapeOutlines(sheet).outline, [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: -1, y: 1 },
      { x: -1, y: 0 },
    ]);

    const pattern: IAutoMovieModelShapePattern = {
      type: "pattern",
      element: {
        type: "extrusion",
        depth: 0.02,
        outer: [
          { x: 0, y: 0 },
          { x: 0.05, y: 0.05 },
          { x: 0, y: 0.1 },
          { across: "x" },
        ],
      },
      rule: {
        type: "lattice",
        fill: {
          outline: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { across: "x" },
          ],
        },
        step: { x: 0.1, y: 0, z: 0 },
        row: { x: 0, y: 0.1, z: 0 },
      },
    };
    const expanded = mirrorShapeOutlines(pattern);
    assert.ok("element" in expanded && expanded.element.type === "extrusion");
    assert.equal(expanded.element.outer.length, 4);
    assert.ok(expanded.rule.type === "lattice" && "outline" in expanded.rule.fill);
    assert.deepEqual(expanded.rule.fill.outline, [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
    ]);
  });
});
