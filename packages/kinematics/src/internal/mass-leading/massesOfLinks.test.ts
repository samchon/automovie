import assert from "node:assert/strict";
import { test } from "vitest";

import { playSquat } from "../test/playSquat";
import { massesOfLinks } from "./massesOfLinks";

test("flight reads the declared links once in any order and returns mass in resolved order", (): void => {
  const { staging } = playSquat();
  const body = staging.bodies[1]!;
  const { rig } = body;
  const link = rig.rig.links[0]!;
  for (const count of [32, 64]) {
    let reads: number = 0;
    const links = Array.from({ length: count }, (_, i) => ({
      ...link,
      get id() { ++reads; return String(i); },
      mass: { ...link.mass!, mass: i + 1 },
    }));
    const resolved = links.map((_, i) => ({ ...rig.links[0]!, id: String(i) }));
    const own = { ...rig, links: resolved, rig: { ...rig.rig, links: links.reverse() } };
    const masses = massesOfLinks({ bodies: [{ ...body, rig: own }] }, [], 0, 1);
    assert.deepEqual(masses.map(({ mass }) => mass), Array.from({ length: count }, (_, i) => i + 1));
    assert.equal(reads, count);
  }
});
