import type { IAutoMovieSoftBodyState } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyStateDigest } from "./softBodyStateDigest";

const rest: IAutoMovieSoftBodyState = {
  domain: "flag",
  state: null,
  step: 0,
  time: 0,
  positions: [],
  velocities: [],
  maxSpeed: 0,
  maxStrain: 0,
  contacts: 0,
};

test("hashes thirty-two zero bytes as the FNV-1a offset times prime^32", () => {
  // Each zero byte leaves the xor unchanged, so the hash is the offset basis
  // multiplied by the prime once per byte, modulo 2^32.
  let hash: bigint = 0x811c9dc5n;
  for (let byte: number = 0; byte < 32; ++byte)
    hash = (hash * 0x01000193n) % 2n ** 32n;
  assert.equal(softBodyStateDigest(rest), hash.toString(16).padStart(8, "0"));
});

test("ignores the domain, the named state and the time", () => {
  assert.equal(
    softBodyStateDigest({ ...rest, domain: "sail", state: "open", time: 9 }),
    softBodyStateDigest(rest),
  );
});

test("tells apart signed zeros and the order of the coordinates", () => {
  const forward: string = softBodyStateDigest({ ...rest, positions: [1, 2] });
  assert.notEqual(softBodyStateDigest({ ...rest, maxSpeed: -0 }), softBodyStateDigest(rest));
  assert.notEqual(softBodyStateDigest({ ...rest, positions: [2, 1] }), forward);
  assert.match(forward, /^[0-9a-f]{8}$/);
});
