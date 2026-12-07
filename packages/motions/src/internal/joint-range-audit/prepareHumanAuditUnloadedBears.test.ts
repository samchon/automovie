import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { prepareHumanAuditUnloadedBears } from "./prepareHumanAuditUnloadedBears";

function plantWindow(
  part: "leftFoot" | "rightFoot",
  start: number,
  end: number,
): IAutoMovieMotionHumanAuditMotion.IWindow {
  return {
    action: "walk",
    start,
    end,
    contact: {
      part,
      kind: "plant",
      support: { kind: "ground" },
      start,
      end,
    },
  };
}

describe("prepareHumanAuditUnloadedBears", () => {
  test("treats interior windows as half-open [start, end), includes film-ending windows at motion.end, and isolates each foot's own plants", () => {
    const motion: IAutoMovieMotionHumanAuditMotion = {
      end: 2.0,
      bones: () => () => [],
      segments: () => [],
    };
    const plants: readonly IAutoMovieMotionHumanAuditMotion.IWindow[] = [
      plantWindow("leftFoot", 0.2, 0.8),
      plantWindow("leftFoot", 1.4, 2.0),
      plantWindow("rightFoot", 0.0, 1.2),
    ];

    const leftBears: (t: number) => boolean = prepareHumanAuditUnloadedBears(
      motion,
      plants,
      "leftFoot",
    );
    const rightBears: (t: number) => boolean = prepareHumanAuditUnloadedBears(
      motion,
      plants,
      "rightFoot",
    );

    assert.equal(leftBears(0.19), false);
    assert.equal(leftBears(0.2), true);
    assert.equal(leftBears(0.8), false);
    assert.equal(leftBears(1.4), true);
    assert.equal(leftBears(2.0), true);

    assert.equal(rightBears(0.0), true);
    assert.equal(rightBears(1.19), true);
    assert.equal(rightBears(1.2), false);
    assert.equal(rightBears(2.0), false);
  });
});
