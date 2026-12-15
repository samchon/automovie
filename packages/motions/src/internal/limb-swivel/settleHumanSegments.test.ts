import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { indexHumanPerformanceView } from "../test/motions/indexHumanPerformanceView";
import { preparedMotion } from "../test/motions/preparedMotion";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { prepareFindSettledHumanSegment } from "../action-placement/prepareFindSettledHumanSegment";
import type { IHumanFrameSegment } from "../frame-composition/IHumanFrameSegment";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareReadHumanDisplay } from "../frame-composition/prepareReadHumanDisplay";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import { prepareHumanLimbReference } from "../mobility-aids/crutches/prepareHumanLimbReference";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { settleHumanSegments } from "./settleHumanSegments";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Film seconds of the placed action. */
const START: number = 1;
const DURATION: number = 0.005;

type Prepared = ReturnType<NonNullable<IAutoMovieMotionHumanSegment["prepare"]>>;

test("partner probes only look up a new settlement interval at its entry", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const second: IAutoMovieMotionHumanSegment = person.segments[1]!;
  const lookups: number[] = [];
  const writers: string[] = [];
  const display: (time: number) => number = prepareReadHumanDisplay(person, (time: number): number => time);
  person.entered = (t: number): IAutoMovieMotionHumanSegment | undefined => {
    lookups.push(t);
    return t >= second.entryTime ? second : t >= first.entryTime ? first : undefined;
  };
  first.prepare = (): Prepared => {
    writers.push("first");
    for (const time of [0.5, 0.25, 0.5, 0]) person.ready!(time);
    display(1);
    person.ready!(1.5);
    person.ready!(0.75);
    writers.push("resume");
    return { success: true, value: first.motion };
  };
  second.prepare = (): Prepared => {
    writers.push("second");
    person.ready!(0.5);
    person.ready!(1);
    return { success: true, value: second.motion };
  };
  assert.equal(second.entryTime, 1);
  settleHumanSegments(state);
  assert.deepEqual(writers, ["first", "second", "resume"]);
  assert.equal(lookups.length, 1);
  assert.equal(lookups[0], 1);
  assert.equal(person.ready, undefined);
});

test("frame reads keep custom readiness live at each probe, including signed zero", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const second: IAutoMovieMotionHumanSegment = person.segments[1]!;
  const selections: number[] = [];
  const calls: number[] = [];
  const frame: ReturnType<typeof prepareReadHumanFrame> = prepareReadHumanFrame(person);
  person.entered = (t: number): IAutoMovieMotionHumanSegment => {
    selections.push(t);
    return t >= 1 ? second : first;
  };
  for (const segment of [first, second])
    segment.composed.representative = (t: number): number => t;
  person.ready = Object.assign(
    function (this: IAutoMovieMotionHumanSegment.IPerson, t: number): void {
      assert.equal(this, person);
      calls.push(t);
    },
    {
      selector: person.entered,
      settleEntered: (): never => assert.fail("a custom callback owns no settlement prefix"),
    },
  );
  const times: number[] = [1, 0.5, 0.5, -0, 0, 1];
  for (const t of times) frame(t);
  // Callback arguments are passed through exactly, including the zero sign.
  for (const observed of [selections, calls]) {
    assert.equal(observed.length, times.length);
    for (let i: number = 0; i < times.length; ++i)
      assert.ok(Object.is(observed[i], times[i]));
  }
});

test("display crosses a shared entry in reverse when a representative leaves its action", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const last: IAutoMovieMotionHumanSegment = person.segments[1]!;
  first.end = 1.5;
  const instant: IAutoMovieMotionHumanSegment = {
    ...last,
    end: last.entryTime,
    composed: { ...last.composed, representative: (): never => assert.fail("shadowed entry") },
  };
  person.segments.splice(1, 0, instant);
  first.composed.representative = (t: number): number => t;
  last.composed.representative = (t: number): number => t === 1.75 ? 0.5 : t;
  person.entered = prepareFindSettledHumanSegment(person.segments);
  const display: (t: number) => IHumanFrameSegment | undefined = prepareReadHumanDisplay(
    person,
    (_time: number, segment: IHumanFrameSegment | undefined): IHumanFrameSegment | undefined => segment,
  );
  assert.equal(display(1), last);
  assert.equal(display(1.75), first);
  assert.equal(display(1.25), last);
  assert.equal(display(0.75), first);
  assert.equal(display(-1), undefined);
  assert.equal(display(1), last);
});

test("an interrupted settlement releases its reader before a new pass", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const second: IAutoMovieMotionHumanSegment = person.segments[1]!;
  const failure: Error = new Error("interrupted preparation");
  const readers: ((t: number) => void)[] = [];
  const writers: string[] = [];
  first.prepare = (): Prepared => {
    readers.push(person.ready!);
    if (readers.length === 1) throw failure;
    writers.push("first");
    person.ready!(1);
    writers.push("resume");
    return { success: true, value: first.motion };
  };
  second.prepare = (): Prepared => {
    writers.push("second");
    return { success: true, value: second.motion };
  };
  assert.throws((): void => settleHumanSegments(state), (error: unknown): boolean => error === failure);
  assert.equal(person.ready, undefined);
  readers[0]!(1);
  assert.equal(writers.length, 0);
  settleHumanSegments(state);
  assert.notEqual(readers[0], readers[1]);
  assert.deepEqual(writers, ["first", "second", "resume"]);
  assert.equal(person.ready, undefined);
});

test("an earlier late placement still settles its predecessors before its own writer", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const second: IAutoMovieMotionHumanSegment = person.segments[1]!;
  const third: IAutoMovieMotionHumanSegment = { ...second, entry: 2, index: 2, entryTime: 0.5 };
  person.segments.push(third);
  person.entered = undefined;
  const writers: string[] = [];
  first.prepare = (): Prepared => {
    writers.push("first");
    person.ready!(0.5);
    writers.push("resume");
    return { success: true, value: first.motion };
  };
  second.prepare = (): Prepared => {
    writers.push("second");
    person.ready!(0.5);
    return { success: true, value: second.motion };
  };
  third.prepare = (): Prepared => {
    writers.push("third");
    return { success: true, value: third.motion };
  };
  settleHumanSegments(state);
  assert.deepEqual(writers, ["first", "second", "third", "resume"]);
});

test("a writer removed during settlement clears its old prop span", async (): Promise<void> => {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const { state }: standingPerformanceState.IResult =
    await standingPerformanceState([{ subject: "cart", frame, points: {} }]);
  const segment: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  const driven: IAutoMovieMotionHumanPerformanceState.IDrivenProp = state.props[0]!.driven!;
  const settled: IAutoMovieMotionHumanPrepared = segment.motion;
  segment.motion = {
    ...settled,
    tracks: [...settled.tracks, {
      type: "prop", prop: "cart", start: 0, end: 1,
      position: { times: [0, 1], width: 3, degree: 1, coefficients: [0, 1, 0, 0, 1, 0] },
      rotation: { times: [0, 1], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
    }],
  };
  driven.replace(segment, [{ start: 0, end: 1, frame: (): IAutoMovieRigidTransform => frame }]);
  assert.ok(driven.at(0.5));
  segment.prepare = (): Prepared => ({ success: true, value: settled });
  settleHumanSegments(state);
  assert.equal(driven.at(0.5), undefined);
});

/**
 * A placed carrier whose one action spans a joint limit that counts its reads.
 * Only the first stage of segment composition reads a limit's joints (one read
 * per stage build here: the limit covers the whole action, so it has a single
 * limited piece), so the count is the number of stage builds.
 */
async function carrier(): Promise<{
  view: ReturnType<typeof indexHumanPerformanceView>;
  segment: IAutoMovieMotionHumanSegment;
  reads: { count: number };
}> {
  const { state, context } = await standingPerformanceState();
  const source: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const body: IAutoMovieMotionHumanBody = source.performer.body;
  const posture: IAutoMovieMotionHumanPosture = {
    ...source.initial,
    joints: {
      ...source.initial.joints,
      rightUpperArm: [0, 90, 0],
      rightLowerArm: [25, 0, 0],
      rightHand: [0, 0, 0],
    },
    limbs: {},
  };
  const at: IAutoMovieResolvedBones = body.poseResolution.prepareBones([
    "chest",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]).map(preparePosedHumanFrame(body)(posture));
  const chest: IAutoMovieResolvedBone = at[AutoMovieCoreBoneIndex.chest]!;
  const hand: IAutoMovieResolvedBone = at[AutoMovieCoreBoneIndex.rightHand]!;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    chest.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(point, chest.worldPosition),
    );
  }
  const reads: { count: number } = { count: 0 };
  const limit: IAutoMovieMotionHumanAuthoring.ILimit = {
    start: 0,
    end: DURATION,
    get joints(): IAutoMovieMotionHumanAuthoring.ILimit["joints"] {
      ++reads.count;
      return {};
    },
  };
  const segment: IAutoMovieMotionHumanSegment = {
    ...source.segments[0]!,
    context: { ...context, body, offset: START },
    offset: START,
    entryTime: START,
    end: START + DURATION,
    anchors: undefined,
    prepare: undefined,
    motion: {
      ...preparedMotion.of([
        {
          type: "posture",
          name: "carrier",
          slot: 0,
          over: false,
          start: 0,
          end: DURATION,
          channels: ["root", "trunk", "rightArm"],
          driven: [],
          read: () => posture,
        },
      ]),
      end: DURATION,
      limits: [limit],
    },
  };
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...source,
    entered: undefined,
    segments: [segment],
    // The carry gives the action anchors, so settling composes it again.
    holds: [
      {
        side: "right",
        prop: "carried",
        fingers: {},
        start: 0,
        end: Infinity,
        carry: {
          frame: "chest",
          position: local(hand.worldPosition),
          elbow: local(at[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition),
          rotation: AutoMovieCoreQuaternion.multiply(
            inverse,
            hand.worldRotation,
          ),
          reference: prepareHumanLimbReference("rightArm")(
            preparePosedHumanFrame(body)(posture),
          ),
          digits: {},
        },
      },
    ],
  };
  segment.composed = composeHumanSegment(person, segment);
  return {
    view: indexHumanPerformanceView({
      ...state,
      people: [person],
      props: [],
      strikes: [],
    }),
    segment,
    reads,
  };
}

test("a placed writer copies the tracks only on installation and stays live on the next pass", async (): Promise<void> => {
  const { view, segment }: Awaited<ReturnType<typeof carrier>> = await carrier();
  view.people[0]!.holds = [];
  const track: IAutoMovieMotionHumanPreparedTrack = segment.motion.tracks[0]!;
  assert.ok(track.type === "posture");
  let calls: number = 0;
  const placed: NonNullable<IAutoMovieMotionHumanPreparedPosture["placed"]> =
    (_time: number, pose: IAutoMoviePose): IAutoMoviePose => pose;
  const original: IAutoMovieMotionHumanPreparedPosture = {
    ...track,
    preparePlaced: (): ReturnType<NonNullable<IAutoMovieMotionHumanPreparedPosture["preparePlaced"]>> => {
      ++calls;
      return { success: true, value: calls === 1 ? undefined : { placed } };
    },
  };
  const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] = [original];
  segment.motion = { ...segment.motion, tracks };
  settleHumanSegments(view);
  assert.equal(calls, 1);
  assert.equal(segment.motion.tracks, tracks);
  settleHumanSegments(view);
  assert.equal(calls, 2);
  assert.notEqual(segment.motion.tracks, tracks);
  const installed: IAutoMovieMotionHumanPreparedTrack = segment.motion.tracks[0]!;
  assert.ok(installed.type === "posture");
  assert.equal(installed.placed, placed);
  assert.equal(original.placed, undefined);
});

// Solving the action builds the first stage once, however many times its new
// anchors and transition re-run the last stage; the person's film-order
// recomposition after every action settles (`composeHumanPerson`) builds it
// once more. Composing whole segments per anchor and transition builds it on
// every re-run instead.
test("settling an anchored action builds its first composition stage once per pass", async () => {
  const { view, segment, reads } = await carrier();
  reads.count = 0;
  settleHumanSegments(view);
  assert.notEqual(segment.anchors, undefined);
  assert.equal(reads.count, 2);
});

test("reading the settled action builds no composition stage", async () => {
  const { view, segment, reads } = await carrier();
  settleHumanSegments(view);
  reads.count = 0;
  // Repeated, reversed and interleaved reads.
  for (const u of [0, 0.5, 1, 1, 0.5, 0, 0.25, 0.75])
    segment.composed.read(START + u * DURATION);
  for (const u of [1, 0, 0.5]) segment.composed.leaf(START + u * DURATION);
  assert.equal(reads.count, 0);
});

test("a refused placed writer keeps its posture without publishing delivery", async (): Promise<void> => {
  const { view, segment }: Awaited<ReturnType<typeof carrier>> = await carrier();
  const declined: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
    kind: "reach",
    axis: "delivery",
    value: "rightHand",
    reason: "the placed wrist cannot reach the delivery site",
    fix: "move the site closer to the carrier",
  }, START);
  segment.motion = {
    ...segment.motion,
    events: [{ name: "delivered", time: DURATION }],
    tracks: segment.motion.tracks.map((track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack =>
      track.type === "posture" ? { ...track, preparePlaced: (): typeof declined => declined } : track),
  };
  const diagnostics: IAutoMovieMotionError[] = [];
  settleHumanSegments({ ...view, diagnostics });
  assert.deepEqual(diagnostics.map(({ path }) => path), ["delivery"]);
  assert.equal(segment.attempted, true);
  assert.deepEqual(segment.motion.events, []);
  assert.ok(segment.motion.tracks.some((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
    track.type === "posture" && track.name === "carrier"));
});

test("reports the fitted carry miss without publishing the attempted action's events", async (): Promise<void> => {
  const { view, segment }: Awaited<ReturnType<typeof carrier>> = await carrier();
  const person: IAutoMovieMotionHumanSegment.IPerson = view.people[0]!;
  const held: IAutoMovieMotionHumanSegment.IHeld = person.holds[0]!;
  const carry: IAutoMovieMotionHumanSegment.ICarry = held.carry!;
  person.holds = [{
    ...held,
    carry: { ...carry, position: { ...carry.position, x: carry.position.x + 2 } },
  }];
  segment.motion = {
    ...segment.motion,
    events: [{ name: "delivered", time: DURATION }],
  };
  const diagnostics: IAutoMovieMotionError[] = [];
  settleHumanSegments({ ...view, diagnostics });
  const miss: IAutoMovieMotionError | undefined =
    diagnostics.find((error: IAutoMovieMotionError): boolean => error.axis === "carry");
  assert.ok(miss !== undefined);
  assert.equal(miss.kind, "reach");
  assert.equal(miss.performer, person.performer.subject);
  assert.equal(miss.act, segment.name);
  assert.equal(miss.location?.filmTime, START);
  assert.ok(miss.location?.point !== undefined);
  assert.ok(typeof miss.value === "number" && miss.value > 1);
  assert.equal(segment.attempted, true);
  assert.deepEqual(segment.motion.events, []);
  assert.ok(segment.motion.tracks.some((track: typeof segment.motion.tracks[number]): boolean =>
    track.type === "posture" && track.name === "carrier"));
  assert.ok(segment.composed.read(START).fits.admission?.success === false);
});

test("constant chest carry replays identically under forward, reverse and shuffled reads", async (): Promise<void> => {
  const { view, segment }: Awaited<ReturnType<typeof carrier>> = await carrier();
  const diagnostics: IAutoMovieMotionError[] = [];
  settleHumanSegments({ ...view, diagnostics });
  assert.deepEqual(diagnostics, []);
  const times: readonly number[] = [0, 0.25, 0.5, 0.75, DURATION];
  const forward = times.map((t: number) => segment.composed.read(t).posture);
  const reverse = [...times].reverse().map((t: number) => segment.composed.read(t).posture).reverse();
  const shuffledOrder: readonly number[] = [3, 0, 4, 1, 2];
  const shuffled = new Array(times.length);
  for (const idx of shuffledOrder) shuffled[idx] = segment.composed.read(times[idx]!).posture;
  for (let i = 0; i < times.length; ++i) {
    assert.deepEqual(reverse[i]!.joints.rightUpperArm, forward[i]!.joints.rightUpperArm);
    assert.deepEqual(reverse[i]!.joints.rightLowerArm, forward[i]!.joints.rightLowerArm);
    assert.deepEqual(reverse[i]!.joints.rightHand, forward[i]!.joints.rightHand);
    assert.deepEqual(shuffled[i]!.joints.rightUpperArm, forward[i]!.joints.rightUpperArm);
    assert.deepEqual(shuffled[i]!.joints.rightLowerArm, forward[i]!.joints.rightLowerArm);
    assert.deepEqual(shuffled[i]!.joints.rightHand, forward[i]!.joints.rightHand);
  }
});
