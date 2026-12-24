import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { selectMotionTakeExport } from "./selectMotionTakeExport";

describe("selectMotionTakeExport", () => {
  const build = (): never => {
    throw new Error("not called");
  };
  const other = (): never => {
    throw new Error("not called");
  };

  test("takes the default export, else the only exported function", () => {
    for (const [namespace, name] of [
      [{ default: build, other }, "default"],
      [{ default: { default: build, other }, other }, "default"],
      [{ rain: build, SEED: 7 }, "rain"],
    ] as const)
      assert.deepEqual(selectMotionTakeExport(namespace, "src/take.ts"), {
        name,
        create: build,
      });
  });

  test("takes the export a saved take names", () => {
    assert.deepEqual(
      selectMotionTakeExport({ default: other, rain: build }, "a.ts", "rain"),
      { name: "rain", create: build },
    );
  });

  test("refuses a module that leaves the function open or lacks the saved one", () => {
    for (const namespace of [{}, { rain: build, snow: other }])
      assert.throws(() => selectMotionTakeExport(namespace, "src/take.ts"), {
        message:
          "Motion take source src/take.ts must default-export the function that builds its take",
      });
    assert.throws(
      () => selectMotionTakeExport({ default: build }, "src/take.ts", "rain"),
      {
        message:
          "Motion take source src/take.ts must export the function rain its saved take names",
      },
    );
  });
});
