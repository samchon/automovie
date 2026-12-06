import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IMember } from "./human-queue-marks/IMember";
import { humanQueueMarks } from "./humanQueueMarks";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

function rank(
  body: IAutoMovieMotionHumanBody,
  subject: string,
  z: number,
  x: number = 0,
  detail: IMember["detail"] = "full",
): IMember {
  return {
    subject,
    body,
    detail,
    place: { at: { x, y: 0, z }, heading: 0 },
  };
}

describe("humanQueueMarks", () => {
  test("projects ordered queue members along the head-to-exit axis", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const marks = humanQueueMarks(
      [rank(body, "head", 0), rank(body, "second", -1.2), rank(body, "third", -2.5)],
      { exit: { x: 0, y: 0, z: 1.5 }, delay: 0.2 },
    );
    assert.equal(marks.length, 3);
    assert.ok(nclose(marks[0]!, 0, 1e-12));
    assert.ok(nclose(marks[1]!, -1.2, 1e-12));
    assert.ok(nclose(marks[2]!, -2.5, 1e-12));
  });

  test("refuses empty queue, negative delay, coincident exit, off-line or non-full member, and overlapping spacing", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const exit = { x: 0, y: 0, z: 1.5 };

    assert.throws(
      () => humanQueueMarks([], { exit }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "queue",
    );
    assert.throws(
      () => humanQueueMarks([rank(body, "head", 0)], { exit, delay: -0.1 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "wait",
    );
    assert.throws(
      () => humanQueueMarks([rank(body, "head", 0)], { exit: { x: 0, y: 0, z: 0 } }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "exit",
    );
    assert.throws(
      () =>
        humanQueueMarks(
          [rank(body, "head", 0), rank(body, "off", -1.2, 0.5)],
          { exit },
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.performer === "off",
    );
    assert.throws(
      () =>
        humanQueueMarks(
          [rank(body, "head", 0), rank(body, "close", -0.1)],
          { exit },
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.performer === "close",
    );
  });
});
