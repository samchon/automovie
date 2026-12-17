import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieArchetypeScenicContainer } from "../../props/container/AutoMovieArchetypeScenicContainer";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createCargoPodArchetype } from "./createCargoPodArchetype";
import { createScenicContainer } from "./createScenicContainer";

function close(actual: number, expected: number | undefined, label: string): void {
  assert.ok(Math.abs(actual - (expected ?? NaN)) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

/** The scenic containers' shares of the whole: how high each part stands. */
const LAYERS = {
  coilBasket: { foot: [0, 0.22], body: [0.22, 0.86], lid: [0.86, 1] },
  woodenFishBasket: { floor: [0, 0.1], "willow-panel-0": [0.1, 1], "willow-panel-7": [0.1, 1] },
  plankCoffer: { "plank-0": [0, 0.85 / 3], "plank-2": [1.7 / 3, 0.85], lid: [0.85, 1] },
  moldedCrate: { floor: [0, 0.12], "rib-x-1-0": [0.12, 0.9], "rib-z--1-4": [0.12, 0.9], "rim-z-1": [0.9, 1] },
  cargoPod: { base: [0, 0.24], shell: [0.24, 0.72], cap: [0.72, 1] },
} satisfies Record<AutoMovieArchetypeScenicContainer.Kind, Record<string, [number, number]>>;

/** The half sides of the supporting rectangle as shares of the width. */
const SUPPORTS = {
  coilBasket: { id: "top", at: 1, share: 0.88 * Math.SQRT1_2 },
  woodenFishBasket: { id: "inside", at: 0.1, share: 0.62 * 0.88 * Math.SQRT1_2 },
  plankCoffer: { id: "top", at: 1, share: 1 },
  cargoPod: { id: "top", at: 1, share: 0.7 * Math.SQRT1_2 },
} as const;

test("builds each container at its drawn size and weight, its parts stacked to the height", (): void => {
  for (const kind of ["coilBasket", "woodenFishBasket", "plankCoffer", "moldedCrate", "cargoPod"] as const)
    for (const seed of [0, 1, 2]) {
      const model = requireArchetypeFixture(createScenicContainer({ kind, id: `set/${kind}` }, seed));
      const { width, depth, height = NaN, mass } = model.dimensions;
      assert.equal(model.id, `set/${kind}`);
      close(archetypeExtent(model, "x").size, width, `${kind} width ${seed}`);
      close(archetypeExtent(model, "z").size, depth, `${kind} depth ${seed}`);
      close(archetypeExtent(model, "y").high, height, `${kind} height ${seed}`);
      close(model.body.mass, mass, `${kind} mass ${seed}`);
      for (const [id, [low, high]] of Object.entries(LAYERS[kind])) {
        const y = archetypeExtent(model, "y", [id]);
        close(y.low, low * height, `${kind} ${id} low ${seed}`);
        close(y.high, high * height, `${kind} ${id} high ${seed}`);
      }
    }
});

test("supports things on each lid or inside floor", (): void => {
  for (const kind of ["coilBasket", "woodenFishBasket", "plankCoffer", "cargoPod"] as const) {
    const model = requireArchetypeFixture(createScenicContainer({ kind }, 1));
    const { width = NaN, depth = NaN, height = NaN } = model.dimensions;
    const { id, at, share } = SUPPORTS[kind];
    assert.deepEqual(model.affordances.map((affordance) => affordance.id), [id]);
    const site = model.affordance(id);
    close(site.frame.translation.y, at * height, `${kind} ${id}`);
    const corner = site.extent?.[2];
    close(corner?.x ?? NaN, (width * share) / 2, `${kind} half width`);
    close(corner?.z ?? NaN, (depth * share) / 2, `${kind} half depth`);
  }
});

test("opens the crate inside its walls, which are 6 % of the shorter side", (): void => {
  const crate = requireArchetypeFixture(createScenicContainer({ kind: "moldedCrate", width: 0.36, depth: 0.32 }, 1));
  const corner = crate.affordance("inside").extent?.[2];
  close(corner?.x ?? NaN, (0.36 - 2 * 0.06 * 0.32) / 2, "half width");
  close(corner?.z ?? NaN, (0.32 - 2 * 0.06 * 0.32) / 2, "half depth");
  assert.equal(crate.parts.filter((part) => part.id.startsWith("rib-x-")).length, 12);
  assert.equal(crate.parts.filter((part) => part.id.startsWith("rib-z-")).length, 8);
});

test("adds a mounting socket at the named pod's foot, which the saved pod lacks", (): void => {
  const mounted = requireArchetypeFixture(createCargoPodArchetype({}, 1));
  const saved = requireArchetypeFixture(createScenicContainer({ kind: "cargoPod" }, 1));
  assert.deepEqual(mounted.shapes(), saved.shapes());
  const mount = mounted.affordance("mount");
  assert.deepEqual(mount.frame.translation, { x: 0, y: 0, z: 0 });
  assert.equal(mount.kind, "socket");
  assert.equal(mount.direction, "along");
  assert.deepEqual(mounted.affordances.map((affordance) => affordance.id), ["top", "mount"]);
});
