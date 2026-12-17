import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanApproachAction } from "./prepareHumanApproachAction";

describe("prepareHumanApproachAction fitted steps", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("an approach arrives on its own travel clock with the gait cuts", (): void => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams> =
      motionActionContext(body, { target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 3 } } }, { offset: 2 });
    const approached: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanApproachAction(context));
    assert.equal(approached.decisive, "arrive");
    assert.equal(approached.interrupts, walkCuts);
    assert.equal(approached.yields, GAIT_YIELDS);
    assert.ok(approached.end > 0);
  });

  test("an approach from a kneeling base still arrives at its point", (): void => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams> =
      motionActionContext(body, { target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 3 } } }, { base: { kind: "kneeling" } });
    const approached: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanApproachAction(context));
    assert.equal(approached.decisive, "arrive");
    assert.ok(approached.end > 0);
  });

  test("a refused route reports its errors and no playable value", (): void => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams> =
      motionActionContext(body, { target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 3 } }, track: true });
    const refused: ReturnType<typeof prepareHumanApproachAction> = prepareHumanApproachAction(context);
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(refused);
    assert.equal(finding.kind, "parameter");
    assert.ok(finding.kind === "parameter");
    assert.equal(finding.axis, "track");
    assert.equal(finding.value, true);
    assert.equal(refused.value, null);
  });
});
