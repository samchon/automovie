import type { IAutoMovieMotionHumanPreparedInput } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanParts } from "./admitHumanParts";

function input(name: string, delay?: number): IAutoMovieMotionHumanPreparedInput {
  return { name, target: { type: "root", entity: "cart" }, ...(delay === undefined ? {} : { delay }) };
}

test("admits parts whose shared inputs read the same frame and delay", () => {
  assert.doesNotThrow((): void =>
    admitHumanParts(
      { subject: "ann" },
      {
        base: prepareHumanPart({ inputs: [input("cart")] }),
        parts: [prepareHumanPart({ inputs: [input("cart")] }), prepareHumanPart({ inputs: [input("bag")] })],
        phases: { end: 1 },
      },
    ),
  );
});

test("names a conflicting input by the part that repeats it, the base first", () => {
  assert.throws(
    (): void =>
      admitHumanParts(
        { subject: "ann" },
        {
          base: prepareHumanPart({ inputs: [input("cart")] }),
          parts: [
            prepareHumanPart({ inputs: [input("bag")] }),
            prepareHumanPart({ inputs: [input("bag"), input("cart", 0.25)] }),
          ],
          phases: { end: 1 },
        },
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "parts[1].inputs[1].name" &&
      error.value === "cart",
  );
});
