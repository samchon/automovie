import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ledgeDropDown } from "./ledgeDropDown";

describe("ledgeDropDown", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const landingY: number = standing.entry.posture.root.y;

  test("releases from a ledge hang at holdSeconds, lands on two feet, and refuses standing entry", () => {
    const elevated = {
      ...standing.entry.posture,
      root: { ...standing.entry.posture.root, y: landingY + 0.5 },
      limbs: {},
    };
    const prepared = ledgeDropDown(
      motionActionContext(
        body,
        { holdSeconds: 0, dropSeconds: 0.9, landingRootHeight: landingY },
        {
          posture: elevated,
          base: { kind: "hanging" },
          supports: [
            { part: "leftHand", kind: "grip", support: { kind: "ground" } },
            { part: "rightHand", kind: "grip", support: { kind: "ground" } },
          ],
        },
      ),
    );
    assert.ok(nclose(prepared.end, 0.9, 1e-12));
    assert.deepEqual(prepared.base, { kind: "standing" });
    assert.equal(prepared.events.find((e) => e.name === "release")?.time, 0);

    assert.throws(
      () =>
        ledgeDropDown(
          motionActionContext(body, {
            holdSeconds: 0,
            dropSeconds: 0.9,
            landingRootHeight: landingY,
          }),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "base",
    );
  });
});
