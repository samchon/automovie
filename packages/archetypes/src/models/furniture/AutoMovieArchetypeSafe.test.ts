import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeSafe } from "./AutoMovieArchetypeSafe";

for (const params of [
  {
    hinge: "left",
    width: 0.45,
    height: 0.6,
    depth: 0.4,
    clearHeight: 0.5,
    clearWidth: 0.36,
    door: 0.06,
    wall: 0.04,
    handleHeight: 0.25,
    handleInset: 0.08,
    handleLength: 0.1,
    dialHeight: 0.4,
    shelves: 0,
    mass: 60,
  },
  {
    hinge: "left",
    width: 0.45,
    height: 0.6,
    depth: 0.4,
    clearHeight: 0.5,
    clearWidth: 0.36,
    door: 0.18,
    wall: 0.04,
    handleHeight: 0.25,
    handleInset: 0.08,
    handleLength: 0.1,
    dialHeight: 0.4,
    shelves: 1,
    mass: 90,
  },
  {
    hinge: "right",
    width: 0.8,
    height: 1.6,
    depth: 0.66,
    clearHeight: 1.32,
    clearWidth: 0.6,
    door: 0.12,
    wall: 0.05,
    handleHeight: 0.9,
    handleInset: 0.16,
    handleLength: 0.16,
    dialHeight: 1.1,
    shelves: 3,
    mass: 490,
  },
] as const)
  test(`the ${params.hinge}-hinged safe has two outside hinges and ${params.shelves} shelves behind the frame`, () => {
    const part = AutoMovieArchetypeSafe.part(params);
    const shelfSites = Array.from({ length: params.shelves }, (_, i) => `shelf${i + 1}`);
    assertPartDetail(part, {
      ports: ["dialFace", "handleGrip", "inside", ...shelfSites],
      state: { dial: 180 },
      label: `safe-${params.hinge}-${params.shelves}-dial`,
    });
    assertPartDetail(part, {
      ports: ["dialFace", "handleGrip", "inside", ...shelfSites],
      state: { combination: 1, handle: 90, door: 90 },
      label: `safe-${params.hinge}-${params.shelves}-open`,
    });
    readPart(part, (safe) => {
      const { height, depth, clearWidth, wall, shelves } = params;
      const sign = params.hinge === "right" ? -1 : 1;
      const edge = sign * (clearWidth / 2);
      assertNear(safe.port("dialFace").at[0], edge - sign * params.handleInset, "dial axis");
      const openDial = safe.port("dialFace", { combination: 1, handle: 90, door: 90 }).at;
      assert.ok(openDial[2] > depth + 0.1, "door swings open with dial");
      for (let i = 1; i <= shelves; ++i) {
        const centre = wall + (i * (height - 2 * wall)) / (shelves + 1);
        assertNear(safe.port(`shelf${i}`).at[1], centre + 0.0075, "shelf surface");
      }
    });
  });
