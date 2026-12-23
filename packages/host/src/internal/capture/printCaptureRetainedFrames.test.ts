import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { printCaptureRetainedFrames } from "./printCaptureRetainedFrames";

describe("printCaptureRetainedFrames", () => {
  test("prints one JSON line and exits 0 when every frame opened", () => {
    let printed: string = "";
    const status: number = printCaptureRetainedFrames(
      (text: string): void => {
        printed += text;
      },
      [
        {
          success: true,
          value: {
            frame: 3,
            picture: { file: "a.png", fileSha256: "ff", inspection: "" },
          },
        },
      ],
      null,
    );
    assert.equal(status, 0);
    assert.equal(
      printed,
      '{"frames":[{"success":true,"frame":3,"file":"a.png","fileSha256":"ff","inspection":""}],"next":null}\n',
    );
  });

  test("keeps an unavailable frame's reason, names the first frame left and exits 1", () => {
    let printed: string = "";
    const status: number = printCaptureRetainedFrames(
      (text: string): void => {
        printed += text;
      },
      [
        {
          success: false,
          value: { frame: 9, picture: null },
          errors: [
            {
              domain: "inspection",
              kind: "retained-frame",
              severity: "error",
              path: "frames[9]",
              value: 9,
              expected: "a PNG",
              reason: "not retained",
              fix: "recapture the frame",
            },
          ],
        },
      ],
      10,
    );
    assert.equal(status, 1);
    assert.equal(
      printed,
      '{"frames":[{"success":false,"frame":9,"reason":"not retained"}],"next":10}\n',
    );
  });
});
