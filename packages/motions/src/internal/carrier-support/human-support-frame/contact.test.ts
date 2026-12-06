import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { contact } from "./contact";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** An entry bearing on the given supports. */
async function entered(
  supports: IAutoMovieMotionHumanEntryState["supports"],
): Promise<Pick<IAutoMovieMotionHumanActionContext, "entry">> {
  const { entry }: IAutoMovieMotionHumanActionContext = motionActionContext(
    await BODY,
    {},
  );
  return { entry: { ...entry, supports } };
}

describe("contact", () => {
  test("continues the support the part already bears on", async () => {
    const context: Pick<IAutoMovieMotionHumanActionContext, "entry"> =
      await entered([
        { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
        {
          part: "rightFoot",
          kind: "plant",
          support: { kind: "prop", subject: "board" },
        },
      ]);
    assert.deepEqual(contact(context, "rightFoot"), {
      kind: "prop",
      subject: "board",
    });
    assert.deepEqual(contact(context, "leftFoot"), { kind: "ground" });
  });

  test("starts an undeclared part on the ground", async () => {
    const context: Pick<IAutoMovieMotionHumanActionContext, "entry"> =
      await entered([
        {
          part: "rightFoot",
          kind: "plant",
          support: { kind: "prop", subject: "board" },
        },
      ]);
    assert.deepEqual(contact(context, "leftHand"), { kind: "ground" });
  });
});
