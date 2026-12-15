import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { gripDuration } from "./gripDuration";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("gripDuration", () => {
  test("times a mechanism by its kind alone, whatever its angle or travel", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const pairs: readonly (readonly [IAutoMovieMotionHumanGrip.IMechanism, IAutoMovieMotionHumanGrip.IMechanism])[] = [
      [{ type: "turn", angle: 15 }, { type: "turn", angle: 180 }],
      [{ type: "slide", travel: 0.05 }, { type: "slide", travel: 0.4 }],
      [{ type: "swing", angle: 20 }, { type: "swing", angle: 120 }],
    ];
    for (const [small, large] of pairs)
      assert.equal(
        gripDuration(context, { mechanism: small }),
        gripDuration(context, { mechanism: large }),
        small.type,
      );
  });

  test("honors an occurrence default override for the matched mechanism only", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const overridden: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [
        requireMotionValue(AutoMovieMotionHumanDefaults.override(context, {
          overrides: [
            {
              key: "drive.swing",
              value: 1.25,
              citation: "Unit test fixture 2026",
            },
          ],
        })),
      ]);
    assert.equal(
      gripDuration(overridden, { mechanism: { type: "swing", angle: 90 } }),
      1.25,
    );
    assert.equal(
      gripDuration(overridden, { mechanism: { type: "press" } }),
      gripDuration(context, { mechanism: { type: "press" } }),
    );
    assert.notEqual(gripDuration(context, { mechanism: { type: "swing", angle: 90 } }), 1.25);
  });
});
