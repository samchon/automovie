import type { IAutoMovieCompilerStorage } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openHumanParameterRig } from "./openHumanParameterRig";

test("replacement competes only with the observed rig generation", async () => {
  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  const writes: (string | null)[] = [];
  let reads = 0;
  const storage: IAutoMovieCompilerStorage = {
    async read(address) {
      assert.equal(address, "rig");
      ++reads;
      return stored;
    },
    async store({ address, expected, bytes }) {
      assert.equal(address, "rig");
      writes.push(expected);
      if ((stored?.generation ?? null) !== expected) return false;
      stored = { generation: "g" + writes.length, bytes, size: bytes.length };
      return true;
    },
  };
  const first = await openHumanParameterRig(storage, "rig");
  assert.equal(first.stored, null);
  assert.equal(await first.publish(Uint8Array.of(1)), true);
  const replace = await openHumanParameterRig(storage, "rig", true);
  const competing = await openHumanParameterRig(storage, "rig", true);
  assert.equal(replace.stored, null);
  assert.equal(await replace.publish(Uint8Array.of(2)), true);
  assert.equal(await competing.publish(Uint8Array.of(3)), false);
  const restored = await openHumanParameterRig(storage, "rig");
  assert.deepEqual(restored.stored?.bytes, Uint8Array.of(2));
  assert.deepEqual(writes, [null, "g1", "g1"]);
  assert.equal(reads, 4);
  await assert.rejects(openHumanParameterRig({
    ...storage, async read() { throw new Error("read failure"); },
  }, "rig", true), /read failure/);
  const failing = await openHumanParameterRig({
    ...storage, async store() { throw new Error("write failure"); },
  }, "rig", true);
  await assert.rejects(failing.publish(Uint8Array.of(4)), /write failure/);
  assert.deepEqual((await openHumanParameterRig(storage, "rig")).stored?.bytes, Uint8Array.of(2));
});
