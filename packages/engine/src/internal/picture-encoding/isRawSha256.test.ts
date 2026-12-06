import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isRawSha256 } from "./isRawSha256";

void test("admits exactly 64 lowercase hexadecimal digits", () => {
  assert.equal(isRawSha256("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"), true);
  assert.equal(isRawSha256("E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855"), false);
  assert.equal(isRawSha256("sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"), false);
  assert.equal(isRawSha256("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b85"), false);
  assert.equal(isRawSha256(0), false);
});
