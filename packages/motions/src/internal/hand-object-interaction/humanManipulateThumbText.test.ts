import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanManipulateThumbText } from "./humanManipulateThumbText";
import { humanManipulateTypeTwoFinger } from "./humanManipulateTypeTwoFinger";

test("fixes the right thumb for the carried-phone overlay row", (): void => {
  const resolve = humanManipulateThumbText.resolve;
  assert.ok(resolve);
  const contacts = [{ site: "send", time: 0.3 }];
  assert.deepEqual(
    resolve({ prop: "phone", contacts, hand: "left", digit: "ring" }),
    { prop: "phone", contacts, hand: "right", digit: "thumb" },
  );
  assert.equal(humanManipulateThumbText.overlay, true);
});

test("binds two-finger typing to both forefingers and retains the text", (): void => {
  const resolve = humanManipulateTypeTwoFinger.resolve;
  assert.ok(resolve);
  assert.deepEqual(resolve({ prop: "keyboard", text: "fi" }), {
    prop: "keyboard",
    text: "fi",
    hand: "both",
    digit: "index",
  });
});
