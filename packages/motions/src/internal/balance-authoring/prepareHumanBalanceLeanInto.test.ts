import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { prepareHumanBalanceLeanInto } from "./prepareHumanBalanceLeanInto";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("prepareHumanBalanceLeanInto", () => {
  test("refuses a force whose required lean exceeds the 0.4 m balance range and prepares tracks for admissible forces", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const phases = prepareAuthoredHumanPhaseSequence(context, {
      phases: [{ name: "hold", length: 1, fixed: true, event: false }],
    });

    // Huge 1000 N lateral force at y = 1.2 m needs > 1.5 m shift -> refused as base/force.
    assert.throws(
      () =>
        prepareHumanBalanceLeanInto(context, {
          phases,
          start: "start",
          end: "end",
          force: {
            type: "force",
            newtons: { x: 0, y: 0, z: 1000 },
            at: { type: "world", transform: { position: { x: 0, y: 1.2, z: 0 }, rotation: ID } },
          },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "force",
    );

    // Modest 80 N force produces root tracks by default and trunk tracks when by === "trunk".
    const rootPart = prepareHumanBalanceLeanInto(context, {
      phases,
      start: "start",
      end: "end",
      force: {
        type: "force",
        newtons: { x: 0, y: 0, z: 80 },
        at: { type: "world", transform: { position: { x: 0, y: 1.2, z: 0 }, rotation: ID } },
      },
    });
    assert.ok(rootPart.tracks.some((track) => track.type === "root"));

    const trunkPart = prepareHumanBalanceLeanInto(context, {
      phases,
      start: "start",
      end: "end",
      by: "trunk",
      force: {
        type: "force",
        newtons: { x: 0, y: 0, z: 80 },
        at: { type: "world", transform: { position: { x: 0, y: 1.2, z: 0 }, rotation: ID } },
      },
    });
    assert.ok(
      trunkPart.tracks.some(
        (track) =>
          track.type === "joint" &&
          (track.bone === "spine" ||
            track.bone === "chest" ||
            track.bone === "upperChest"),
      ),
    );
  });
});
