import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { declared } from "./declared";
import { fixed } from "./fixed";
import { instant } from "./instant";

const law: { balance: IAutoMovieMotionHumanBalance } = {
  balance: { by: "trunk", from: { event: "start" }, to: { event: "end" } },
};

describe("fixed", () => {
  test("refuses a weighted shift on a pose that cannot move, naming the part and reason", () => {
    assert.throws(
      (): void => fixed({ balance: {} }, "the pose is fixed", law),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "balance.by" &&
        error.value === "trunk" &&
        error.reason === "the pose is fixed",
    );
  });

  test("admits no shift and a zero-weight shift", () => {
    assert.doesNotThrow((): void => fixed({}, "the pose is fixed", law));
    assert.doesNotThrow((): void =>
      fixed({ balance: { weight: 0 } }, "the pose is fixed", law),
    );
  });
});

describe("declared", () => {
  test("declares the window only when the params give a balance", () => {
    const window: IAutoMovieMotionHumanBalance.Window = null;
    assert.deepEqual(declared({}, window), {});
    assert.deepEqual(declared({ balance: {} }, window), { balanceWindow: null });
  });
});

describe("instant", () => {
  test("anchors a bound on its own performer unless it names another, copying only given fields", () => {
    assert.deepEqual(instant({ event: "lift" }, "self"), { of: "self", event: "lift" });
    assert.deepEqual(instant({ of: "partner", event: "lift", index: 0, offset: -0.5 }, "self"), {
      of: "partner",
      event: "lift",
      index: 0,
      offset: -0.5,
    });
  });
});
