import type { IAutoMovieRenderDrawActivity } from "@automovie/render";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRenderProgressObserver } from "./createRenderProgressObserver";

describe("createRenderProgressObserver", () => {
  function observe(
    activities: readonly (readonly [number, IAutoMovieRenderDrawActivity])[],
    interval?: number,
  ): string[] {
    const printed: string[] = [];
    let at: number = 0;
    const observer: (activity: IAutoMovieRenderDrawActivity) => void =
      createRenderProgressObserver(
        (text: string): void => {
          printed.push(text);
        },
        (): number => at,
        interval,
      );
    for (const [time, activity] of activities) {
      at = time;
      observer(activity);
    }
    return printed;
  }

  function draw(frame: number): IAutoMovieRenderDrawActivity {
    return {
      type: "requested",
      stage: "draw-frame",
      frame,
      frameCount: 100,
      seconds: frame / 25,
    };
  }

  test("prints the first and the last of 100 frames drawn within one interval", () => {
    assert.deepEqual(
      observe(
        Array.from(
          { length: 100 },
          (_, frame: number): readonly [number, IAutoMovieRenderDrawActivity] => [
            frame,
            draw(frame),
          ],
        ),
      ),
      [
        "render: draw-frame 1/100 at 0 s\n",
        "render: draw-frame 100/100 at 3.96 s\n",
      ],
    );
  });

  test("shares one line per interval among repeated stages", () => {
    assert.deepEqual(
      observe(
        [
          [0, draw(0)],
          [10, { type: "requested", stage: "draw-pass", seconds: 0 }],
          [500, draw(1)],
          [509, { type: "requested", stage: "draw-pass", seconds: 0.04 }],
          [510, draw(2)],
          [511, { type: "requested", stage: "draw-pass", seconds: 0.08 }],
        ],
        500,
      ),
      [
        "render: draw-frame 1/100 at 0 s\n",
        "render: draw-pass at 0 s\n",
        "render: draw-frame 3/100 at 0.08 s\n",
      ],
    );
  });

  test("prints a stage it has never heard of, and no acknowledgement", () => {
    const mix: IAutoMovieRenderDrawActivity["stage"] =
      "mix" as IAutoMovieRenderDrawActivity["stage"];
    assert.deepEqual(
      observe([
        [0, { type: "requested", stage: "mount" }],
        [1, { type: "requested", stage: mix }],
        [2, { type: "acknowledged", stage: "encode", elapsedMilliseconds: 3 }],
      ]),
      ["render: mount\n", "render: mix\n"],
    );
  });
});
