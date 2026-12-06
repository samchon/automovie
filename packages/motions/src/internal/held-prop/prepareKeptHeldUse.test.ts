import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { prepareKeptHeldUse } from "./prepareKeptHeldUse";

function unexpectedRead(): never {
  throw new Error("Admission must precede reading the body and tool");
}

const UNREAD: Parameters<typeof prepareKeptHeldUse>[0] = {
  get body() {
    return unexpectedRead();
  },
  get entry() {
    return unexpectedRead();
  },
  get offset() {
    return unexpectedRead();
  },
  prop: unexpectedRead,
};

test("keeps no grasp when no held tool use is requested", (): void => {
  assert.equal(prepareKeptHeldUse(UNREAD, "right", {}, null), null);
});

test("refuses a second handle without a primary grasp", (): void => {
  assert.throws(
    () => prepareKeptHeldUse(UNREAD, "right", { other: "support" }, null),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "other" &&
      error.value === "support",
  );
});

test("requires a working point on the held tool and a body region", (): void => {
  const grasp = { handle: "grip", line: "square" } as const;
  assert.throws(
    () =>
      prepareKeptHeldUse(
        UNREAD,
        "right",
        { prop: "cup", point: "rim", grasp },
        null,
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "grasp" &&
      error.value === grasp,
  );
});
