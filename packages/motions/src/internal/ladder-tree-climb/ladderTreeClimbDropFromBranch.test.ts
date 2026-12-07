import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ladderTreeClimbDropFromBranch } from "./ladderTreeClimbDropFromBranch";

describe("ladderTreeClimbDropFromBranch", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const landingY: number = standing.entry.posture.root.y;

  function hangingContext(
    params: { holdSeconds: number; dropSeconds: number; landingRootHeight: number },
    elevate: number = 0.6,
  ) {
    const elevated = {
      ...standing.entry.posture,
      root: { ...standing.entry.posture.root, y: landingY + elevate },
      limbs: {},
    };
    const ctx = motionActionContext(body, params, {
      posture: elevated,
      base: { kind: "hanging" },
      supports: [
        {
          part: "leftHand",
          kind: "grip",
          support: { kind: "prop", subject: "tree", point: "bough" },
        },
        {
          part: "rightHand",
          kind: "grip",
          support: { kind: "prop", subject: "tree", point: "bough" },
        },
      ],
    });
    return {
      ...ctx,
      entry: {
        ...ctx.entry,
        feet: {
          left: { ...ctx.entry.feet.left, planted: false },
          right: { ...ctx.entry.feet.right, planted: false },
        },
      },
    };
  }

  test("holds entry grips until release, descends on fixed phase durations, and finishes standing", () => {
    const prepared = ladderTreeClimbDropFromBranch(
      hangingContext({ holdSeconds: 0.3, dropSeconds: 1.0, landingRootHeight: landingY }),
    );
    assert.ok(nclose(prepared.end, 1.3, 1e-12));
    assert.deepEqual(prepared.ends, { kind: "standing" });
    assert.equal(prepared.decisive, "release");

    const release = prepared.events.find((e) => e.name === "release");
    const land = prepared.events.find((e) => e.name === "land");
    assert.ok(release !== undefined && nclose(release.time, 0.3, 1e-12));
    assert.ok(land !== undefined && land.time > 0.3 && land.time < 1.3);
  });

  test("refuses non-hanging entries, invalid hold or drop durations, and non-descending routes", () => {
    assert.throws(
      () =>
        ladderTreeClimbDropFromBranch(
          motionActionContext(body, {
            holdSeconds: 0.2,
            dropSeconds: 0.8,
            landingRootHeight: landingY,
          }),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "base",
    );
    assert.throws(
      () =>
        ladderTreeClimbDropFromBranch(
          hangingContext({ holdSeconds: -0.1, dropSeconds: 0.8, landingRootHeight: landingY }),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "holdSeconds",
    );
    assert.throws(
      () =>
        ladderTreeClimbDropFromBranch(
          hangingContext({ holdSeconds: 0, dropSeconds: 0, landingRootHeight: landingY }),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "dropSeconds",
    );
    assert.throws(
      () =>
        ladderTreeClimbDropFromBranch(
          hangingContext(
            { holdSeconds: 0, dropSeconds: 0.8, landingRootHeight: landingY },
            0,
          ),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "entry.root.y",
    );
  });
});
