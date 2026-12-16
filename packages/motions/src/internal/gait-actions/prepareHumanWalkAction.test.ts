import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanSide,
  IAutoMovieErrorFeasible,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";

/** A footfall cue `prepareHumanWalk` names: the side, the instant and the side's step ordinal. */
const FOOTFALL: RegExp = /^(left|right)(ToeOff|HeelStrike)(\d+)$/;

describe("prepareHumanWalkAction fitted steps", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  function walk(params: IAutoMovieMotionHumanWalkParams): ReturnType<typeof prepareHumanWalkAction> {
    return prepareHumanWalkAction(motionActionContext<IAutoMovieMotionHumanWalkParams>(body, params, { offset: 4 }));
  }

  test("a walk cues each footfall in alternating order and arrives at its last heel strike", (): void => {
    const walked: IAutoMovieMotionHumanPrepared = requireMotionValue(walk({ to: { x: 0, y: 0, z: 2 } }));
    const footfalls: IAutoMovieMotionEvent[] = walked.events.filter(
      ({ name }: IAutoMovieMotionEvent): boolean => FOOTFALL.test(name),
    );
    // Each step lifts and then lands one foot, and a walk ends with a closing pair.
    assert.equal(footfalls.length % 2, 0);
    assert.ok(footfalls.length >= 4);
    const lead: AutoMovieHumanSide = footfalls[0]!.name.startsWith("left") ? "left" : "right";
    const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    for (let i: number = 0; i < footfalls.length / 2; ++i) {
      const side: AutoMovieHumanSide = i % 2 === 0 ? lead : other;
      const count: number = Math.floor(i / 2) + 1;
      const lift: IAutoMovieMotionEvent = footfalls[2 * i]!;
      const land: IAutoMovieMotionEvent = footfalls[2 * i + 1]!;
      assert.equal(lift.name, `${side}ToeOff${count}`);
      assert.equal(land.name, `${side}HeelStrike${count}`);
      assert.ok(lift.time >= 0 && lift.time < land.time, `${lift.name} ${lift.time} precedes ${land.name} ${land.time}`);
    }
    const last: IAutoMovieMotionEvent = footfalls.at(-1)!;
    for (const name of ["lastFootfall", "arrive"] as const) {
      const cue: IAutoMovieMotionEvent | undefined = walked.events.find(
        (event: IAutoMovieMotionEvent): boolean => event.name === name,
      );
      assert.ok(cue !== undefined, name);
      assert.ok(nclose(cue.time, last.time, 0), `${name} ${cue.time} is the closing heel strike ${last.time}`);
      assert.ok(nclose(cue.time, walked.end, 0), `${name} ${cue.time} ends the walk ${walked.end}`);
    }
  });

  test("each foot stays planted on the entered ground and both closing heels hold to the end", (): void => {
    const walked: IAutoMovieMotionHumanPrepared = requireMotionValue(walk({ to: { x: 0, y: 0, z: 2 } }));
    for (const side of ["left", "right"] as const) {
      const part: "leftFoot" | "rightFoot" = `${side}Foot`;
      const windows: IAutoMovieMotionHumanPrepared["contacts"] = walked.contacts.filter(
        (contact: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean => contact.part === part,
      );
      assert.ok(windows.length > 0, part);
      for (const window of windows) {
        assert.equal(window.kind, "plant");
        assert.equal(window.support.kind, "ground");
        assert.ok(window.start >= 0 && window.start <= window.end && window.end <= 1, `${part} ${window.start}..${window.end}`);
      }
      const closing: IAutoMovieMotionHumanPrepared["contacts"][number] | undefined = windows.find(
        (window: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean => nclose(window.end, 1, 0),
      );
      assert.ok(closing !== undefined, `${part} bears through the closing instant`);
      assert.equal(closing.socket, "heel");
    }
  });

  test("a walk publishes the walk cut table and the gait's yielded channels by identity", (): void => {
    const walked: IAutoMovieMotionHumanPrepared = requireMotionValue(walk({ to: { x: 0, y: 0, z: 2 } }));
    assert.equal(walked.interrupts, walkCuts);
    assert.equal(walked.yields, GAIT_YIELDS);
  });

  test("a negative step width is refused at admission and retains no walk", (): void => {
    const refused: ReturnType<typeof prepareHumanWalkAction> = walk({ to: { x: 0, y: 0, z: 2 }, width: -0.1 });
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.equal(refused.warnings, undefined);
    assert.equal(refused.errors.length, 1);
    const error: IAutoMovieMotionError = refused.errors[0]!;
    assert.equal(error.domain, "motion");
    assert.equal(error.severity, "error");
    assert.equal(error.kind, "parameter");
    assert.equal(error.axis, "width");
    assert.equal(error.path, "width");
    assert.equal(error.value, -0.1);
    assert.ok(error.reason.startsWith("the walk's width -0.1 lies outside [0, "), error.reason);
    assert.ok(error.fix.startsWith("give width within [0, "), error.fix);
    const feasible: IAutoMovieErrorFeasible | null = error.feasible;
    assert.ok(feasible !== null && feasible.kind === "range");
    const minimum: number | null = feasible.minimum;
    assert.ok(minimum !== null && nclose(minimum, 0, 0) && Object.is(minimum, 0), "the closed minimum is +0");
    assert.equal(feasible.maximum, null);
    assert.equal(feasible.unit, "");
    assert.equal(feasible.open, undefined);
  });
});
