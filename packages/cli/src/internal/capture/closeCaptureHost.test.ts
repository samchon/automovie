import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { closeCaptureHost } from "./closeCaptureHost";

describe("closeCaptureHost", () => {
  test("closes the browser before its draw page", async () => {
    const order: string[] = [];
    await closeCaptureHost(host(order, false));
    assert.deepEqual(order, ["browser", "page"]);
  });

  test("still stops the draw page when the browser refuses to close, then rejects with that refusal", async () => {
    const order: string[] = [];
    await assert.rejects(closeCaptureHost(host(order, true)), /browser crashed/u);
    assert.deepEqual(order, ["browser", "page"]);
  });
});

function host(order: string[], refuse: boolean): Pick<IOpenedCaptureHost, "browser" | "page"> {
  return {
    browser: {
      version: (): string => "Chromium 1",
      newPage: async () => {
        throw new Error("not used");
      },
      close: async (): Promise<void> => {
        order.push("browser");
        if (refuse) throw new Error("browser crashed");
      },
    },
    page: {
      url: "http://127.0.0.1:1/index.html",
      close: async (): Promise<void> => {
        order.push("page");
      },
    },
  };
}
