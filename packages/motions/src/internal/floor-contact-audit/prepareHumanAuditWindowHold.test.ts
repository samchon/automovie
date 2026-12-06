import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAuditWindowHold } from "./prepareHumanAuditWindowHold";

describe("prepareHumanAuditWindowHold", (): void => {
  // Only the film's end matters to the hold.
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 2,
    bones: () => () => [],
    segments: () => [],
  };
  const contact: IAutoMovieMotionHumanContactWindow = {
    part: "leftFoot",
    kind: "plant",
    start: 0,
    end: 1,
    support: { kind: "ground" },
  };
  const window = (start: number, end: number): IAutoMovieMotionHumanAuditMotion.IWindow => ({
    action: "stand",
    contact,
    start,
    end,
  });

  test("holds a window from its start up to but not at its end", (): void => {
    const held: (t: number) => boolean = prepareHumanAuditWindowHold(
      motion,
      window(0.5, 1),
    );
    assert.deepEqual([0.49, 0.5, 0.99, 1].map(held), [false, true, true, false]);
  });

  test("holds a window that reaches the film end at the end itself", (): void => {
    const held: (t: number) => boolean = prepareHumanAuditWindowHold(
      motion,
      window(0.5, 2),
    );
    assert.deepEqual([0.49, 0.5, 2].map(held), [false, true, true]);
  });
});
