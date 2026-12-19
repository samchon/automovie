import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { measurePhaseOperation } from "../../phase-clock/measurePhaseOperation";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import { timeHumanOperation } from "./timeHumanOperation";

let context: IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

const at = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget => ({
  type: "world",
  transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

const goal = (
  side: "left" | "right",
  target: IAutoMovieMotionFrameTarget,
  start: string,
  end?: string,
): IAutoMovieMotionHumanReachGoalStage<string> => ({
  type: "goal",
  goal: { effector: { type: "hand", side }, target },
  start,
  ...(end === undefined ? {} : { end }),
});

const timed = (operation: IAutoMovieMotionHumanOperand): IHumanOperationTiming =>
  requireMotionValue(timeHumanOperation(context, "length.operation", operation));

const second = ({ events }: IHumanOperationTiming, name: string): number =>
  events.find((event) => event.name === name)!.time;

test("a flight over a takeoff waits for the push to open, and is timed from it", (): void => {
  const launch = { type: "course", apex: 0.15 } as const;
  const flight = AutoMovieMotionHumanFlight.arc({ start: "flight", end: "end", launch });
  const takeoff = AutoMovieMotionHumanFlight.takeoff({
    start: "start", time: "flight", feet: "both", launch, depth: 80,
  });
  const scope = (opened: number | undefined) => ({
    takeoff: (operation: IAutoMovieMotionHumanOperand) =>
      operation === flight ? takeoff.props : undefined,
    opened: (instant: string): number | undefined =>
      instant === "start" ? 0 : opened,
  });
  const waiting = readMotionFinding(
    timeHumanOperation(context, "length.operation", flight, scope(undefined)),
  );
  assert.equal(waiting.axis, "length.operation.takeoff");
  const flown: IHumanOperationTiming = requireMotionValue(
    timeHumanOperation(context, "length.operation", flight, scope(0.5)),
  );
  assert.ok(flown.seconds > 0);
  assert.deepEqual(flown.events.map(({ name }) => name), ["apex"]);
});

test("a farther goal takes longer, and a held goal adds no time", (): void => {
  const reach = (z: number, end?: string): IHumanOperationTiming =>
    timed({
      type: "reachArm",
      props: { side: "right", stages: [goal("right", at(-0.2, 1.2, z), "met", end)] },
    });
  assert.ok(second(reach(0.5), "met") > second(reach(0.3), "met"));
  const held: IHumanOperationTiming = reach(0.5, "let");
  assert.equal(second(held, "let"), second(held, "met"));
  assert.equal(held.seconds, second(reach(0.5), "met"));
});

test("two hands that share an instant both arrive when the slower one can", (): void => {
  const near: IAutoMovieMotionFrameTarget = at(0.25, 1, 0.25);
  const far: IAutoMovieMotionFrameTarget = at(-0.1, 1.7, 0.45);
  const alone = (side: "left" | "right", target: IAutoMovieMotionFrameTarget): number =>
    timed({
      type: "reachArm",
      props: { side, stages: [goal(side, target, "met")] },
    }).seconds;
  const both: number = timed({
    type: "reachBoth",
    props: {
      left: { side: "left", stages: [goal("left", near, "met")] },
      right: { side: "right", stages: [goal("right", far, "met")] },
    },
  }).seconds;
  assert.equal(both, Math.max(alone("left", near), alone("right", far)));
  assert.ok(alone("left", near) < alone("right", far));
});

test("a return takes as long as the same distance out", (): void => {
  const place: IAutoMovieMotionFrameTarget = at(-0.2, 1.3, 0.4);
  const reached: IHumanOperationTiming = timed({
    type: "reachArm",
    props: { side: "right", stages: [goal("right", place, "met")], back: "end" },
  });
  assert.equal(reached.seconds, 2 * second(reached, "met"));
});

test("a paced stroke covers its travel out and back on every cycle", (): void => {
  const strokes = (count: number, speed: number): number =>
    timed({
      type: "of",
      props: {
        stroke: {
          type: "between",
          from: { effector: { type: "hand", side: "right" }, target: at(0, 1, 0.3) },
          to: { effector: { type: "hand", side: "right" }, target: at(0, 1, 0.5) },
        },
        count,
        speed,
        start: "start",
        end: "end",
      },
    }).seconds;
  assert.ok(Math.abs(strokes(3, 0.4) - 3) < 1e-9);
  assert.ok(Math.abs(strokes(1, 0.8) - 0.5) < 1e-9);
});

test("a stroke that only turns has no pace to time it by", (): void => {
  const finding = readMotionFinding(
    timeHumanOperation(context, "length.operation", {
      type: "of",
      props: {
        stroke: { type: "twist", angle: 30 } as never,
        effector: { type: "hand", side: "right" },
        count: 2,
        start: "start",
        end: "end",
      },
    }),
  );
  assert.equal(finding.axis, "stroke");
});

test("a phase takes the stretch between two events, and an unknown event lists the known", (): void => {
  const operation: IAutoMovieMotionHumanOperand = {
    type: "reachArm",
    props: {
      side: "right",
      stages: [
        goal("right", at(-0.2, 1.2, 0.3), "first"),
        goal("right", at(-0.2, 1.2, 0.5), "second"),
      ],
    },
  };
  const whole: IHumanOperationTiming = timed(operation);
  const stretch: number = requireMotionValue(
    measurePhaseOperation(context, "length", {
      type: "operation",
      operation,
      start: "first",
      end: "second",
    }),
  ).duration;
  assert.equal(stretch, second(whole, "second") - second(whole, "first"));
  const refused = readMotionFinding(
    measurePhaseOperation(context, "length", { type: "operation", operation, end: "third" }),
  );
  assert.equal(refused.axis, "length.end");
  assert.match(refused.fix, /first, second/);
});

test("a leap times its measured release and touchdown without inventing the rise", (): void => {
  const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
  const frame = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 0.5, z: 0 },
    rotation: identity,
  });
  const seat: IAutoMovieMotionHumanProp = {
    subject: "seat",
    frame: frame(0),
    points: { seat: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
    motion: (t: number): IAutoMovieRigidTransform => frame(0.4 * t),
  };
  const seated: IAutoMovieMotionHumanActionContext = motionActionContext(context.body, {}, {
    at: { x: 0, y: 0.5, z: 0 },
    props: [seat],
    base: { kind: "seated" },
    supports: [{ part: "seat", kind: "seat", support: { kind: "prop", subject: "seat", point: "seat" } }],
  });
  const operation = AutoMovieMotionHumanFlight.leap({
    start: "leave",
    time: "touch",
    end: "end",
    seat: { type: "site", entity: "seat", site: "seat" },
  });
  const measured: IHumanOperationTiming = requireMotionValue(
    timeHumanOperation(seated, "length.operation", operation),
  );
  assert.ok(measured.seconds > 0);
  assert.equal(second(measured, "left"), 0);
  assert.equal(second(measured, "touchdown"), measured.seconds);
  assert.equal(measured.events.some(({ name }) => name === "stood"), false);
});

test("a tether times the first measured taut, lowest and rebound instants", (): void => {
  const elevated: IAutoMovieMotionHumanActionContext = motionActionContext(context.body, {}, {
    at: { x: 0, y: 3, z: 0 },
  });
  const root = elevated.entry.posture.root;
  const length = 1;
  const slack = 0.3;
  const operation = AutoMovieMotionHumanFlight.tether({
    anchor: at(root.x, root.y + length - slack, root.z),
    length,
    stiffness: context.body.massModel.mass * 49,
    damping: 0,
    start: "cord",
    end: "end",
  });
  const measured: IHumanOperationTiming = requireMotionValue(
    timeHumanOperation(elevated, "length.operation", operation),
  );
  assert.ok(measured.seconds > 0);
  assert.deepEqual(measured.events.map(({ name }) => name), ["taut", "lowest", "rebound"]);
  assert.ok(second(measured, "taut") < second(measured, "lowest"));
  assert.equal(second(measured, "lowest"), measured.seconds);
  assert.equal(second(measured, "rebound"), measured.seconds);
});

test("an operation no law times is refused at its own address", (): void => {
  const finding = readMotionFinding(
    timeHumanOperation(context, "length.operation", {
      type: "freeHand",
      side: "left",
      operation: { type: "defaults" } as never,
    }),
  );
  assert.equal(finding.axis, "length.operation.operation");
});
