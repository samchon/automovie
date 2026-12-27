import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSelfContact } from "../../internal/self-contact/prepareHumanSelfContact";
import { restoreHumanSkin } from "../../internal/skin-rig/restoreHumanSkin";
import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { timeHumanContact } from "./timeHumanContact";

test("capture times readback and measurement once and excludes the snapshot", (): void => {
  const { skin } = bindHumanTube(false);
  const contact = prepareHumanSelfContact(skin);
  const own = skin.instantiate();
  const foreign = restoreHumanSkin(skin).instantiate();
  const ticks: number[] = [1, 4, 15, 20];
  const now = (): number => ticks.shift() ?? assert.fail("unexpected clock read");
  try {
    assert.throws(() => timeHumanContact(contact, foreign, now), /different preparation/u);
    const first = contact.inspect(own);
    assert.equal(first.kind, "placed");
    assert.ok(!("placement" in first));
    assert.ok(!("milliseconds" in first.measurement));
    const before = first.trace(0);
    assert.equal(ticks.length, 4);
    const timed = timeHumanContact(contact, own, now);
    assert.equal(ticks.length, 0);
    assert.equal(timed.placement, 3);
    assert.equal(timed.milliseconds, 5);
    assert.deepEqual(timed.model, first.model);
    assert.deepEqual(timed.positions, first.positions);
    assert.deepEqual(timed.measurement.pairs, first.measurement.pairs);
    assert.deepEqual(timed.trace(0), before);
  } finally {
    own.dispose();
    foreign.dispose();
  }
});
