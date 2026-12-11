import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { captureRefusal } from "../../test/motions/captureRefusal";
import { reader } from "./reader";
import { isHumanMotionAbort, createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

const context = (performer: (subject: string) => unknown) => ({ performer }) as unknown as IAutoMovieMotionHumanActionContext;

test("reads the partner's performer", () => {
  const read = {};
  assert.equal(reader(context(() => read), "bearer" as never, "ben"), read);
});

test("restates an unknown partner as a participant refusal on the role", () => {
  const refusal = captureRefusal(isHumanMotionAbort, () =>
    reader(
      context(() => {
        throw createHumanMotionAbort({ kind: "participant", axis: "subject", value: "ben", reason: "absent", fix: "cast" });
      }),
      "bearer" as never,
      "ben",
    ),
  );
  assert.equal(refusal?.axis, "partners.bearer");
  assert.equal(refusal?.value, "ben");
  assert.equal(refusal?.reason, "absent");
});

test("passes other errors through", () => {
  const error = new Error("x");
  assert.throws(
    () =>
      reader(
        context(() => {
          throw error;
        }),
        "bearer" as never,
        "ben",
      ),
    (thrown: unknown): boolean => thrown === error,
  );
});
