import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareReadHumanStanceObservation } from "../../foot-support/prepareReadHumanStanceObservation";
import { readHumanBalanceFeetCentre } from "../../balance-authoring/readHumanBalanceFeetCentre";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { prepareBalanceLeanInto } from "./prepareBalanceLeanInto";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const HEIGHT: number = 1.2;

describe("prepareBalanceLeanInto", () => {
  test("a force beyond the lean's reach refuses at its own address", async () => {
    const { context, phases } = await fixture();
    const refused: ReturnType<typeof prepareBalanceLeanInto> =
      prepareBalanceLeanInto(context, phases, push(1000), "operands[2]");
    const finding: ReturnType<typeof readMotionFinding> =
      readMotionFinding(refused);
    assert.equal(refused.value, null);
    assert.deepEqual(
      [finding.kind, finding.axis],
      ["base", "operands[2].props.force"],
    );
  });

  test("the shifted weight's moment about the feet meets the force's", async () => {
    const { context, phases } = await fixture();
    const newtons: number = 80;
    const part = requireMotionValue(
      prepareBalanceLeanInto(context, phases, push(newtons), "operands[0]"),
    );
    const posture: IAutoMovieMotionHumanPosture = requireMotionValue(
      prepareReadHumanStanceObservation(context)(0.5),
    );
    const root = part.tracks.find((track) => track.type === "root");
    assert.ok(root?.type === "root");
    // The lean is laid over the stance, so its root track is the shift itself.
    const moved: number = prepareReadPreparedVector(root.position)(0.5).z;
    const weight: number =
      context.body.massModel.mass * AutoMovieCoreGravity.STANDARD;
    const arm: number = HEIGHT - readHumanBalanceFeetCentre(posture).y;
    assert.ok(Math.abs(moved * weight + newtons * arm) < 1e-6 * weight);
  });

  test("a lean of the trunk keeps the hips and bends the spine", async () => {
    const { context, phases } = await fixture();
    const part = requireMotionValue(
      prepareBalanceLeanInto(
        context,
        phases,
        { ...push(80), by: "trunk" },
        "operands[0]",
      ),
    );
    assert.ok(
      part.tracks.some(
        (track): boolean => track.type === "joint" && track.bone === "spine",
      ),
    );
    assert.ok(part.tracks.every((track): boolean => track.type !== "root"));
  });
});

async function fixture(): Promise<{
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<"start" | "end" | "hold">;
}> {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await BODY,
    {},
  );
  return {
    context,
    phases: requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "hold", length: 1, fixed: true, event: false }],
      }),
    ),
  };
}

/** A level push toward +Z at chest height. */
function push(
  newtons: number,
): IAutoMovieMotionHumanBalance.ILeanInto<"start" | "end"> {
  return {
    start: "start",
    end: "end",
    force: {
      type: "force",
      newtons: { x: 0, y: 0, z: newtons },
      at: {
        type: "world",
        transform: {
          position: { x: 0, y: HEIGHT, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    },
  };
}
