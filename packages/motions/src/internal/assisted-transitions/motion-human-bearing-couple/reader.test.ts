import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { reader } from "./reader";

const context = (performer: (subject: string) => unknown) => ({ performer }) as unknown as IAutoMovieMotionHumanActionContext;

test("reads the partner's performer", () => {
  const read = {};
  assert.equal(reader(context(() => read), "bearer" as never, "ben"), read);
});

test("restates an unknown partner as a participant refusal on the role", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    reader(
      context(() => {
        throw new AutoMovieMotionHumanRefusal({ kind: "participant", axis: "subject", value: "ben", reason: "absent", fix: "cast" });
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
