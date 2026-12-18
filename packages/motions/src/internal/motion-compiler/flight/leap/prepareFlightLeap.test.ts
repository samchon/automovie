import { AutoMovieCoreGravity, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartFlightLeap,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { evaluatorPrepareRead } from "../../../evaluator/evaluatorPrepareRead";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { preparedMotion } from "../../../test/motions/preparedMotion";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";

const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
const frame = (x: number): IAutoMovieRigidTransform => ({
  position: { x, y: 0.5, z: 0 },
  rotation: identity,
});

let body: IAutoMovieMotionHumanBody;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function fixture(): {
  context: IAutoMovieMotionHumanActionContext;
  leap: IAutoMovieMotionHumanPartFlightLeap<"hold" | "leave" | "touch" | "start" | "end">;
  drift: number;
} {
  const drift = 0.9;
  const seat: IAutoMovieMotionHumanProp = {
    subject: "seat",
    frame: frame(0),
    points: { seat: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
    motion: (t: number): IAutoMovieRigidTransform => frame(drift * t),
  };
  const context = motionActionContext(body, {}, {
    at: { x: 0, y: 0.5, z: 0 },
    props: [seat],
    base: { kind: "seated" },
    supports: [{ part: "seat", kind: "seat", support: { kind: "prop", subject: "seat", point: "seat" } }],
  });
  return {
    context,
    drift,
    leap: AutoMovieMotionHumanFlight.leap<"hold" | "leave" | "touch" | "start" | "end">({
      start: "leave",
      time: "touch",
      end: "end",
      seat: { type: "site", entity: "seat", site: "seat" },
      push: { x: 0.1, y: 0, z: 0 },
    }),
  };
}

function compile(
  context: IAutoMovieMotionHumanActionContext,
  leap: IAutoMovieMotionHumanPartFlightLeap<"hold" | "leave" | "touch" | "start" | "end">,
): ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human<"hold" | "leave" | "touch">>> {
  const timing: IAutoMovieMotionHumanPhases.ISequence<"hold" | "leave" | "touch"> = {
    phases: [
      { name: "hold", length: 0.2, event: false, fixed: true },
      { name: "leave", length: { type: "operation", operation: leap, end: "touchdown" }, event: false, fixed: true },
      { name: "touch", length: 1, event: false, fixed: true },
    ],
  };
  return AutoMovieMotionCompiler.human<"hold" | "leave" | "touch">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "flightLeap", index: 0 },
    parts: [],
    policy: {},
  })(context, { timing, operands: [leap] });
}

function rootAt(
  motion: IAutoMovieMotionHumanPrepared,
  context: IAutoMovieMotionHumanActionContext,
  t: number,
): IAutoMovieVector3 {
  return evaluatorPrepareRead(body, { ...preparedMotion.of(motion.tracks), end: motion.end })(
    t,
    [],
    undefined,
    context.entry.posture,
  ).root;
}

test("a leap operation compiles through the composition, inherits the seat and lands standing", (): void => {
  const { context, leap, drift } = fixture();
  const motion = requireMotionValue(compile(context, leap));
  assert.deepEqual(motion.events.map(({ name }) => name), ["left", "touchdown", "stood"]);
  assert.equal(motion.ends?.kind, "standing");
  const start = 0.2;
  const touchdown = motion.events.find(({ name }) => name === "touchdown")!.time;
  const duration = touchdown - start;
  const origin = context.entry.posture.root;
  const middle = rootAt(motion, context, start + duration / 2);
  assert.ok(Math.abs(rootAt(motion, context, start / 2).x - (origin.x + (drift * start) / 2)) < 1e-7);
  assert.ok(Math.abs(middle.x - (origin.x + drift * start + duration / 2)) < 1e-7);
  assert.ok(Math.abs(middle.y - (origin.y - (AutoMovieCoreGravity.STANDARD * duration ** 2) / 8)) < 1e-7);
  const before = rootAt(motion, context, touchdown - 1e-5);
  const after = rootAt(motion, context, touchdown + 1e-5);
  assert.ok(AutoMovieCoreVector3.distance(before, after) < 1e-4);
});

test("a leap refuses a wrong seat and a touchdown cue the flight does not measure", (): void => {
  const { context, leap } = fixture();
  const wrong = compile(context, {
    ...leap,
    props: { ...leap.props, seat: { type: "site", entity: "seat", site: "wrong" } },
  });
  if (wrong.success) assert.fail("a wrong seat was not refused");
  assert.ok(wrong.errors[0]!.axis.endsWith("seat"), wrong.errors[0]!.axis);
  const mistimed = compile(context, {
    ...leap,
    props: { ...leap.props, start: "hold" },
  });
  if (mistimed.success) assert.fail("a mistimed touchdown was not refused");
  assert.ok(mistimed.errors[0]!.axis.endsWith("time"), mistimed.errors[0]!.axis);
});
