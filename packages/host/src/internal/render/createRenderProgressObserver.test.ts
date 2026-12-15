import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRenderProgressObserver } from "./createRenderProgressObserver";

describe("createRenderProgressObserver", () => {
  test("prints a requested frame at most once a second and every requested key stage", () => {
    let printed: string = "";
    const clock: number[] = [0, 400, 999, 1_000, 2_500];
    let at: number = 0;
    const observe = createRenderProgressObserver(
      (text: string): void => {
        printed += text;
      },
      (): number => clock[at++] ?? Infinity,
    );
    observe({ type: "requested", stage: "mount" });
    for (let frame: number = 0; frame < 5; ++frame)
      observe({
        type: "requested",
        stage: "draw-frame",
        frame,
        frameCount: 5,
        seconds: frame / 24,
      });
    observe({ type: "acknowledged", stage: "encode", elapsedMilliseconds: 3 });
    observe({ type: "requested", stage: "write-frame", frame: 4 });
    observe({ type: "requested", stage: "encode" });
    assert.equal(
      printed,
      [
        "render: mount",
        "render: drawing frame 1/5 at 0 s",
        `render: drawing frame 4/5 at ${3 / 24} s`,
        `render: drawing frame 5/5 at ${4 / 24} s`,
        "render: encode",
        "",
      ].join("\n"),
    );
  });
});
