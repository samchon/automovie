import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { writeUint32BigEndian } from "./writeUint32BigEndian";

void test("writes the most significant byte first at the offset", () => {
  const out = new Uint8Array(6);
  writeUint32BigEndian(out, 1, 0x01020304);
  assert.deepEqual([...out], [0, 1, 2, 3, 4, 0]);
  writeUint32BigEndian(out, 2, 0xffffffff);
  assert.equal(new DataView(out.buffer).getUint32(2), 0xffffffff);
});
