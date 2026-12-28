import assert from "node:assert/strict";
import { test } from "vitest";

import {
  atMoment, createBarrierStaging, createCartRig, createLimbWalker, createRidingBarrier,
  createRowRig, stageLimbWalk,
} from "../../test-inputs.ts";

test("visits each hinge name and each wheel once and keeps forks before rolling hubs", () => {
  for (const size of [8, 16]) {
    let wheels = 0;
    let names = 0;
    const hinges: string[] = [];
    const inputs = Array.from({ length: size }, (_, i) => {
      Object.defineProperty(hinges, i, { get() { ++names; return "n" + i; } });
      return {
        get id() { ++wheels; return "w" + i; },
        steers: i % 2 === 0,
        at: { x: i, y: 0, z: 0 },
      };
    });
    const row = createRowRig("row", hinges, { speed: 90 });
    const cart = createCartRig("cart", inputs);
    assert.equal(wheels, size);
    assert.equal(names, size);
    assert.equal(cart.links.length, 1 + size * 1.5);
    assert.equal(cart.sites.at(-1)!.id, "deck");
    for (let i = 0; i < size; ++i) {
      const joint = row.joints[i]!;
      assert.equal(joint.parent, i === 0 ? "root" : "n" + (i - 1) + "Link");
      assert.equal(joint.motion.axes[0]!.speed, 90);
      const hub = cart.joints[Math.floor(i * 1.5) + 1]!;
      assert.equal(hub.id, "w" + i + "Hub");
      assert.equal(hub.frame.position.x, i % 2 === 0 ? 0 : i);
      assert.equal(cart.sites[i]!.on.id, hub.child);
    }
  }
});

test("keeps independent barrier, riding, and walk schedules", () => {
  assert.deepEqual(atMoment("beat", 0), { type: "instant", id: "beat", offset: 0 });
  const barrier = createBarrierStaging({ angle: 70, end: 9 });
  assert.equal(barrier.statements.length, 6);
  const last = barrier.statements.at(-1)!;
  assert.ok(last.type === "goal");
  assert.deepEqual(last.aim.within, { least: 70, most: 70 });
  const required = createRidingBarrier({ demand: true }).statements.at(-1)!;
  assert.ok(required.type === "goal" && required.required);
  for (const layout of ["flat", "marked"] as const) {
    const rig = createLimbWalker(layout);
    assert.equal(rig.links.length, rig.joints.length + 1);
    assert.equal(rig.sites.length, 8);
    for (const order of ["before", "after", "overlay"] as const) {
      const staged = stageLimbWalk(() => ({ x: 0, y: 0, z: 1, w: 0 }), layout, "turn", order);
      const walk = staged.statements.find(({ id }) => id === "walk");
      assert.ok(walk && walk.type === "group");
      const ids = walk.statements.map(({ id }) => id);
      assert.equal(ids.indexOf("turn"), order === "overlay" ? -1 : order === "before" ? 0 : ids.length - 1);
      assert.equal(staged.statements.at(-1)!.id, order === "overlay" ? "layer" : "rise");
    }
  }
});
