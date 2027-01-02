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

  test("expands strings-panel, lattice loose rings, and growth within shapes while returning non-outlined shapes unchanged", (): void => {
    const box = { type: "box" as const, width: 1, height: 1, depth: 1 };
    assert.equal(mirrorShapeOutlines(box), box);

    const stringsPattern: IAutoMovieModelShapePattern = {
      type: "pattern",
      rule: {
        type: "strings",
        width: 0.002,
        depth: 0.002,
        panel: {
          outline: [
            { x: 0, y: 0 },
            { x: 0.5, y: 0.5 },
            { x: 0, y: 1 },
            { across: "x" },
          ],
          holes: [
            [
              { x: 0, y: 0.2 },
              { x: 0.1, y: 0.5 },
              { x: 0, y: 0.8 },
              { across: "x" },
            ],
          ],
        },
        families: [{ along: { x: 0, y: 1 }, pitch: 0.05 }],
      },
    };
    const expandedStrings = mirrorShapeOutlines(stringsPattern);
    assert.ok(!("element" in expandedStrings) && expandedStrings.rule.type === "strings" && "outline" in expandedStrings.rule.panel);
    assert.deepEqual(expandedStrings.rule.panel.outline, [
      { x: 0, y: 0 },
      { x: 0.5, y: 0.5 },
      { x: 0, y: 1 },
      { x: -0.5, y: 0.5 },
    ]);
    assert.deepEqual(expandedStrings.rule.panel.holes, [
      [
        { x: 0, y: 0.2 },
        { x: 0.1, y: 0.5 },
        { x: 0, y: 0.8 },
        { x: -0.1, y: 0.5 },
      ],
    ]);

    const growthPattern: IAutoMovieModelShapePattern = {
      type: "pattern",
      element: box,
      rule: {
        type: "growth",
        seed: 1,
        first: "stem",
        radius: 0.05,
        rounds: 2,
        limbs: {
          stem: { length: 0.5, taper: 0.5, gnarl: 0, twist: 0, sections: 1 },
        },
        within: {
          shape: {
            type: "sheet",
            outline: [
              { x: 0, y: 0 },
              { x: 0.4, y: 0.2 },
              { x: 0, y: 0.4 },
              { across: "x" },
            ],
          },
        },
      },
    };
    const expandedGrowth = mirrorShapeOutlines(growthPattern);
    assert.ok("element" in expandedGrowth && expandedGrowth.rule.type === "growth" && expandedGrowth.rule.within !== undefined);
    assert.equal(expandedGrowth.rule.within.shape.type, "sheet");
    assert.deepEqual(expandedGrowth.rule.within.shape.outline, [
      { x: 0, y: 0 },
      { x: 0.4, y: 0.2 },
      { x: 0, y: 0.4 },
      { x: -0.4, y: 0.2 },
    ]);
  });
});
