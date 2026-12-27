import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDeliveryVideoLog } from "../delivery/createDeliveryVideoLog";
import { prepareReferenceVideo } from "./prepareReferenceVideo";

describe("prepareReferenceVideo", (): void => {
  for (const fault of ["write", "finish", "none"]) {
    test(`keeps decoder evidence with fault at ${fault}`, async (): Promise<void> => {
      const frames: Uint8Array[] = [];
      let aborted: number = 0;
      let finished: number = 0;
      const cause: Error = new Error("Decoder refused");
      const log = createDeliveryVideoLog();
      const reference = prepareReferenceVideo({
        async write(bytes): Promise<void> {
          frames.push(bytes);
          if (fault === "write") throw cause;
        },
        async finish(): Promise<string> {
          ++finished;
          if (fault === "finish") throw cause;
          return "";
        },
        async abort(): Promise<void> {
          ++aborted;
        },
      }, log);
      const first: Uint8Array = Uint8Array.of(0, 0, 0, 255);
      const last: Uint8Array = Uint8Array.of(1, 2, 3, 4);
      assert.equal(await reference.write(first), fault !== "write");
      assert.equal(reference.failed, fault === "write");
      assert.equal(await reference.write(last), true);
      const result = await reference.finish();
      assert.equal(frames[0], first);
      assert.equal(frames.length, fault === "write" ? 1 : 2);
      if (fault !== "write") assert.equal(frames[1], last);
      assert.equal(aborted, fault === "write" ? 1 : 0);
      assert.equal(finished, fault === "write" ? 0 : 1);
      assert.equal(result.success, fault === "none");
      assert.equal(reference.failed, fault !== "none");
      if (result.success) assert.equal(result.value, log);
      else {
        assert.equal(result.value, null);
        assert.equal(result.errors.length, 1);
        assert.equal(result.errors[0]!.path, "reference.video");
        assert.equal(result.errors[0]!.value, cause);
      }
    });
  }
});
