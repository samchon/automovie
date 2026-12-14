import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { SupportFrameFixture } from "../../test/motions/SupportFrameFixture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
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

  test("continues a part's declared support and starts an undeclared part on the ground", async () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(await BODY, {});
    const onCart = { entry: { ...context.entry, supports: [SupportFrameFixture.standingOn("cart")] } };
    assert.deepEqual(contact(context, "leftHand"), { kind: "ground" });
    assert.deepEqual(contact(onCart, "leftFoot"), { kind: "prop", subject: "cart" });
    assert.deepEqual(contact(onCart, "rightFoot"), { kind: "ground" });
  });
});
