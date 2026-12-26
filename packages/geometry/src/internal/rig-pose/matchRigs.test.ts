import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { INumberedRig } from "./INumberedRig";
import { matchRigs } from "./matchRigs";

describe("matchRigs", () => {
  test("indexes 256 reversed links and coordinates in linear O(N) reads with -1 for missing entries", () => {
    const count: number = 256;
    let idReads: number = 0;
    let ofReads: number = 0;

    const fromLinks = Array.from({ length: count }, (_, i) => ({
      get id(): string {
        ++idReads;
        return `link-${i}`;
      },
    })) as unknown as INumberedRig["links"];

    const fromCoords = Array.from({ length: count }, (_, i) => ({
      get of(): string {
        ++ofReads;
        return `joint-${i}`;
      },
      axis: i % 3,
    })) as unknown as INumberedRig["coordinates"];

    const toLinks = [
      ...Array.from({ length: count }, (_, i) => ({ id: `link-${count - 1 - i}` })),
      { id: "missing-link" },
    ] as unknown as INumberedRig["links"];

    const toCoords = [
      ...Array.from({ length: count }, (_, i) => ({
        of: `joint-${count - 1 - i}`,
        axis: (count - 1 - i) % 3,
      })),
      { of: "missing-joint", axis: 0 },
    ] as unknown as INumberedRig["coordinates"];

    const matched = matchRigs(
      { links: fromLinks, coordinates: fromCoords },
      { links: toLinks, coordinates: toCoords },
    );

    assert.equal(matched.links.length, count + 1);
    assert.equal(matched.coordinates.length, count + 1);
    for (let i: number = 0; i < count; ++i) {
      assert.equal(matched.links[i], count - 1 - i);
      assert.equal(matched.coordinates[i], count - 1 - i);
    }
    assert.equal(matched.links[count], -1);
    assert.equal(matched.coordinates[count], -1);
    assert.ok(idReads <= 2 * count, `expected <= ${2 * count} id reads, got ${idReads}`);
    assert.ok(ofReads <= 2 * count, `expected <= ${2 * count} of reads, got ${ofReads}`);
  });
});
