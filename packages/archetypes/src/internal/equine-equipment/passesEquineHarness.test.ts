import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import type { IEquineHarnessPassesResult } from "./IEquineHarnessPassesResult";
import { chestEquineHarness } from "./chestEquineHarness";
import { passesEquineHarness } from "./passesEquineHarness";

const RIG: AutoMovieArchetypeEquine.IRig = AutoMovieArchetypeEquine.rig({
  withersHeight: 1.6,
  girth: AutoMovieArchetypeHorse.PROFILE.girth(1.6),
});

describe("passesEquineHarness", (): void => {
  const passes: Readonly<IEquineHarnessPassesResult> = passesEquineHarness(RIG);

  test("runs the neck strap from the collar a third of the way round to over the crest", (): void => {
    assert.deepEqual(passes.foot, chestEquineHarness(RIG, Math.PI / 3));
    assert.equal(passes.crest.x, RIG.crest.x);
    assert.equal(passes.crest.z, RIG.crest.z);
    assert.ok(passes.crest.y > RIG.crest.y);
    assert.ok(
      Math.hypot(
        passes.ring.x - (passes.foot.x + passes.crest.x) / 2,
        passes.ring.y - (passes.foot.y + passes.crest.y) / 2,
        passes.ring.z - (passes.foot.z + passes.crest.z) / 2,
      ) < 1e-15,
    );
  });

  test("sets the bit a strap's thickness off the head beside the mouth, as the crest is off the neck", (): void => {
    assert.equal(passes.bit.y, RIG.mouth.y);
    assert.equal(passes.bit.z, RIG.mouth.z);
    assert.ok(
      Math.abs(
        passes.bit.x - RIG.headRadius - (passes.crest.y - RIG.crest.y),
      ) < 1e-15,
    );
  });

  test("sets the terret over the back at the hitch's station", (): void => {
    assert.equal(passes.terret.z, RIG.hitch.z);
    assert.ok(passes.terret.y > RIG.back);
    assert.ok(passes.terret.x > 0);
  });
});
