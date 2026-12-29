import { readEveryOrder } from "@automovie/config";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import { linkFrame } from "../staging-reporting/linkFrame";
import { partedLoad } from "../test/partedLoad";
import { playStated } from "../test/playStated";
import { createContext } from "./createContext";
import { laidFrame } from "./laidFrame";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { prepareFrameReaders } from "./prepareFrameReaders";

const BLOCK: IAutoMovieRig = {
  type: "rig",
  id: "block",
  materials: [],
  sites: [],
  links: [{ id: "body", mass: null, solids: [] }],
};

describe("prepareFramePlayer caching and bounded heldCache guards", (): void => {
  test("a report emits sweeps only for the selected body with and without mass", () => {
    for (const size of [8, 16]) {
      const { motion } = playStated({
        end: 1,
        bodies: Array.from({ length: size }, (_, i) => ({ id: "box" + i, rig: BLOCK, place: [i, 0, 0] })),
        statements: [],
      });
      const select = prepareFrameReaders(motion, null);
      const last = size - 1;
      for (const roots of [null, Int32Array.of(last)]) {
        const read = select(motion, new Set([last]), roots);
        for (const side of ["right", "left"] as const) {
          const { sweeps } = read(0.5, side);
          assert.equal(sweeps[last]!.frames[0], last);
          assert.deepEqual(Object.keys(sweeps), [String(last)]);
        }
      }
    }
  });

  test("prepares once, reuses canonical held frame across N reads, skips out-of-range sweeps, and never caches non-canonical frames", (): void => {
    const played = playStated({
      end: 2,
      bodies: [{ id: "mover", rig: BLOCK, place: [[0, 1], 0, 0] }],
      statements: [],
    });
    const baseFixed: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const canonicalHeld: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: {
        type: "held",
        frame: { type: "body", body: "mover" },
        at: { type: "instant", id: "start" },
      },
      of: [baseFixed],
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: 0,
    };
    const frames: readonly IAutoMovieResolvedFrame[] = [canonicalHeld];

    // A preparation reads the orders of the motion, and each reading sweeps the joints of the rig once.
    let orders: number = 0;
    let sweeps: number = 0;
    const [body] = played.motion.bodies;
    const { rig } = body!.rig;
    const motion: IAutoMovieStagedMotion = {
      ...played.motion,
      get orders() { ++orders; return played.motion.orders; },
      bodies: [{ ...body!, rig: { ...body!.rig, rig: { ...rig, get joints() { ++sweeps; return rig.joints!; } } } }],
    };
    const alone = AutoMovieKinematicsMotionPlaying.prepare({ motion, bodies: Int32Array.of(0) }).value;
    const perPreparation: number = orders;
    assert.ok(perPreparation > 0);
    sweeps = 0;
    alone.read({ second: 0.5, side: "right", rates: true });
    assert.equal(sweeps, 1);

    orders = 0;
    const player = prepareFramePlayer(createContext({ ...played, motion }, null), frames);
    assert.equal(orders, perPreparation);

    sweeps = 0;
    const n: number = 16;
    for (let i: number = 0; i < n; ++i) {
      const res = player.place(frames, (2 * i) / n, "right");
      assert.ok(Array.isArray(res), "expected placed frames");
    }
    // Exactly N current-time sweeps + 1 held-time sweep (canonical held frame cached!).
    assert.equal(sweeps, n + 1, `expected ${n + 1} sweeps, got ${sweeps}`);

    // Out-of-range held moment performs zero recursive sweeps.
    const beforeOor: number = sweeps;
    const oorHeld: IAutoMovieResolvedFrameDerived = {
      ...canonicalHeld,
      moment: 999,
    };
    const oor = player.place([oorHeld], 0.5, "right");
    assert.ok(!Array.isArray(oor) && "type" in oor && oor.type === "open");
    assert.equal(sweeps, beforeOor, "out-of-range held moment must do 0 sweeps");

    // Non-canonical fresh held frames are NOT cached in heldCache (prevents unbounded strong Map retention).
    const freshHeld: IAutoMovieResolvedFrameDerived = { ...canonicalHeld };
    const beforeFresh: number = sweeps;
    player.place([freshHeld], 0.25, "right");
    const afterFirstFresh: number = sweeps;
    player.place([freshHeld], 0.5, "right");
    const afterSecondFresh: number = sweeps;
    // Each non-canonical read sweeps both held time and current time (2 reads each), proving freshHeld was NOT inserted into heldCache!
    assert.equal(afterFirstFresh - beforeFresh, 2);
    assert.equal(afterSecondFresh - afterFirstFresh, 2);
    // Nothing of all this prepared the motion again.
    assert.equal(orders, perPreparation);
  });
});

test("the order of the moments changes neither a frame that is kept from the begin nor one that is read then", (): void => {
  const context: IMeasureContext = partedLoad();
  const mass: IAutoMovieResolvedFrameDerived = {
    type: "derived", rule: { type: "mass", bodies: ["crate"] }, of: [],
    bodies: Int32Array.of(1), statements: new Int32Array(), moment: -1,
  };
  const kept: IAutoMovieResolvedFrameDerived = {
    ...mass, of: [mass],
    rule: { type: "held", frame: { type: "mass", bodies: ["crate"] }, at: { type: "instant", id: "start" } },
    moment: context.schedule.seconds.indexOf(0),
  };
  const both: readonly IAutoMovieResolvedFrame[] = [kept, mass];
  const read = readEveryOrder(
    () => {
      const player: IFramePlayer = prepareFramePlayer(context, both);
      return ({ asked, second, side }) => {
        const placed = player.place(asked, second, side);
        assert.ok(!("type" in placed));
        return placed;
      };
    },
    [both, [mass]].flatMap((asked) =>
      ([[0, "right"], [0.5, "left"], [0.5, "right"], [1, "left"]] as const).map(([second, side]) => ({ asked, second, side }))),
  );
  assert.deepEqual(read.kept, read.fresh);
  // The load of 2 kg one metre aside leaves the 8 kg at 0.5 s.
  const places = read.kept.backward!.slice(0, 4).map(([first]) => first!.map(({ at }) => at.position.x));
  for (const [at, expected] of [[0.2, 0.2], [0.2, 0.2], [0.2, 0], [0.2, 0]].entries())
    for (const [frame, x] of expected.entries()) assert.ok(Math.abs(places[at]![frame]! - x) <= 1e-12, `${at}: ${places[at]}`);
});

test("a mass frame uses one sweep and follows the connected links on either side of a cut", (): void => {
  const context: IMeasureContext = partedLoad();
  const frames: readonly IAutoMovieResolvedFrame[] = [{
    type: "derived", rule: { type: "mass", bodies: ["crate"] }, of: [],
    bodies: Int32Array.of(1), statements: new Int32Array(), moment: -1,
  }];
  let visits: number = 0;
  const body: IAutoMovieStagedBody = context.motion.bodies[1]!;
  const rig: IAutoMovieResolvedRig = {
    ...body.rig,
    links: body.rig.links.map((link: IAutoMovieResolvedLink): IAutoMovieResolvedLink => ({
      ...link, get joint(): number { ++visits; return link.joint; },
    })),
  };
  const motion: IAutoMovieStagedMotion = {
    ...context.motion, bodies: [context.motion.bodies[0]!, { ...body, rig }],
  };
  const player: IFramePlayer = prepareFramePlayer({ ...context, motion }, frames);
  for (const [second, side, x, joints] of [
    [1, "left", 0, 1], [0.5, "left", 0.2, 2], [0.5, "right", 0, 1], [0, "right", 0.2, 2],
  ] as const) {
    visits = 0;
    const placed: ReturnType<IFramePlayer["place"]> = player.place(frames, second, side);
    assert.ok(!("type" in placed));
    assert.ok(Math.abs(placed[0]!.at.position.x - x) <= 1e-12);
    assert.equal(visits, joints);
  }
});

test("one report prepares a repeated selection once and forgets it on replacement", () => {
  const context = partedLoad();
  let reads = 0;
  const motion: IAutoMovieStagedMotion = {
    ...context.motion,
    get orders() { ++reads; return context.motion.orders; },
  };
  const report = createContext({ ...context, motion }, null);
  const first = [linkFrame(1, 0)];
  const placed = prepareFramePlayer(report, first).place(first, 0.5, "left");
  assert.ok(!("type" in placed));
  const initial = reads;
  assert.ok(initial > 0);
  for (let i = 0; i < 10; ++i) {
    const next = [linkFrame(1, 0)];
    assert.deepEqual(prepareFramePlayer(report, next).place(next, 0.5, "left"), placed);
  }
  assert.equal(reads, initial);
  prepareFramePlayer(report, [linkFrame(0, 0)]);
  assert.ok(reads > initial);
  const changed = reads;
  prepareFramePlayer(report, first);
  assert.ok(reads > changed);
  const mass: IAutoMovieResolvedFrameDerived = {
    type: "derived", rule: { type: "mass", bodies: ["crate"] }, of: [],
    bodies: Int32Array.of(1), statements: new Int32Array(), moment: -1,
  };
  const weighed = prepareFramePlayer(report, [mass]).place([mass], 0.5, "left");
  assert.ok(!("type" in weighed));
  assert.ok(Math.abs(weighed[0]!.at.position.x - 0.2) < 1e-12);
  const after = reads;
  prepareFramePlayer(report, first);
  assert.ok(reads > after);
  const fresh = reads;
  prepareFramePlayer(createContext(report, null), first);
  assert.ok(reads > fresh);
});

test("one report reads its own laid motion and held moment after a missing one", () => {
  function moving(x: number): playStated.IPlayed {
    return playStated({
      end: 2, bodies: [{ id: "mover", rig: BLOCK, place: [[x, 1], 0, 0] }],
      statements: [], instants: { middle: 1 },
    });
  }
  const played = moving(2);
  const report = createContext(played, moving(4).motion);
  const link = linkFrame(0, 0);
  const base = laidFrame(link);
  const held: IAutoMovieResolvedFrameDerived = {
    type: "derived",
    rule: { type: "held", frame: { type: "body", body: "mover" }, at: { type: "instant", id: "middle" } },
    bodies: Int32Array.of(0), of: [link], statements: new Int32Array(),
    moment: played.schedule.seconds.indexOf(1),
  };
  const frames = [link, base, held];
  const first = prepareFramePlayer(report, frames);
  function places(player: IFramePlayer, second: number): number[] {
    const answer = player.place(frames, second, "right");
    assert.ok(!("type" in answer));
    return answer.map(({ at }) => at.position.x);
  }
  assert.deepEqual(places(first, 0.25), [2.25, 4.25, 3]);
  const missing = prepareFramePlayer({ ...report, laid: null }, frames).place(frames, 0.25, "right");
  assert.ok("type" in missing && missing.type === "open");
  const other = prepareFramePlayer({ ...report, laid: moving(6).motion }, frames);
  assert.deepEqual(places(other, 0.5), [2.5, 6.5, 3]);
  const absent = [link, base, { ...held, moment: 999 }];
  assert.ok("type" in prepareFramePlayer(report, absent).place(absent, 0.5, "right"));
  assert.deepEqual(places(first, 1.25), [3.25, 5.25, 3]);
  assert.deepEqual(places(prepareFramePlayer(report, frames), 1.5), [3.5, 5.5, 3]);
});

test("one report distinguishes mass roots even with the same selected links", () => {
  const report = partedLoad();
  function frames(root: number): readonly IAutoMovieResolvedFrame[] {
    return [linkFrame(0, 0), linkFrame(1, 0), {
      type: "derived", of: [], statements: new Int32Array(), moment: -1,
      rule: { type: "mass", bodies: [root === 0 ? "floor" : "crate"] },
      bodies: Int32Array.of(root),
    }];
  }
  const crate = frames(1);
  const floor = frames(0);
  const moving = prepareFramePlayer(report, crate);
  const fixed = prepareFramePlayer(report, floor);
  for (const [player, asked, side, expected] of [
    [moving, crate, "left", 0.2], [fixed, floor, "left", 2 / 18],
    [moving, crate, "right", 0], [moving, crate, "left", 0.2],
  ] as const) {
    const answer = player.place(asked, 0.5, side);
    assert.ok(!("type" in answer));
    assert.ok(Math.abs(answer[2]!.at.position.x - expected) < 1e-12);
  }
});

test("one report keeps a complete selection through a failed and a nested preparation", () => {
  const source = partedLoad();
  const crate = [linkFrame(1, 0)];
  const floor = [linkFrame(0, 0)];
  let reads = 0;
  let enter: (() => void) | undefined;
  const motion: IAutoMovieStagedMotion = {
    ...source.motion,
    get orders() {
      ++reads;
      const run = enter;
      enter = undefined;
      run?.();
      return source.motion.orders;
    },
  };
  const report = createContext({ ...source, motion }, null);
  const first = prepareFramePlayer(report, crate);
  const placed = first.place(crate, 0.25, "right");
  assert.ok(!("type" in placed));
  const select = report.selectBodies!;
  const before = select(motion, new Set([1]), null);
  const missing = select(motion, new Set([2]), null);
  assert.ok(missing(0.25, "right").sweeps.every((links) => links === null));
  const failed = reads;
  assert.equal(select(motion, new Set([1]), null), before);
  assert.equal(reads, failed);

  let inside = false;
  enter = () => {
    inside = true;
    assert.deepEqual(prepareFramePlayer(report, crate).place(crate, 0.25, "right"), placed);
    throw new Error("interrupted preparation");
  };
  assert.throws(() => prepareFramePlayer(report, floor), /interrupted preparation/);
  assert.ok(inside);
  const resumed = reads;
  assert.deepEqual(prepareFramePlayer(report, crate).place(crate, 0.25, "right"), placed);
  assert.equal(reads, resumed);
  const changed = prepareFramePlayer(report, floor).place(floor, 0.25, "right");
  assert.ok(!("type" in changed));
  assert.ok(reads > resumed);
  assert.deepEqual(first.place(crate, 0.25, "right"), placed);
});
test("one report can read a held body after a nested delay threw", () => {
  const source = playStated({
    end: 2, bodies: [{ id: "mover", rig: BLOCK, place: [[0, 1], 0, 0] }],
    statements: [], instants: { middle: 1 },
  });
  let interrupt = false;
  const body = source.motion.bodies[0]!;
  const report = createContext({
    ...source,
    motion: {
      ...source.motion,
      bodies: [{
        ...body,
        get exists() {
          if (interrupt) throw new Error("interrupted lifetime");
          return body.exists;
        },
      }],
    },
  }, null);
  const link = linkFrame(0, 0);
  const delayed: IAutoMovieResolvedFrameDerived = {
    type: "derived", of: [link], bodies: Int32Array.of(0),
    rule: { type: "delayed", frame: { type: "body", body: "mover" }, seconds: 0.25 },
    moment: -1, statements: new Int32Array(),
  };
  const held: IAutoMovieResolvedFrameDerived = {
    ...delayed,
    rule: { type: "held", frame: delayed.rule, at: { type: "instant", id: "middle" } },
    of: [delayed], moment: source.schedule.seconds.indexOf(1),
  };
  const frames = [held];
  const player = prepareFramePlayer(report, frames);
  interrupt = true;
  assert.throws(() => player.place(frames, 1.5, "right"), /interrupted lifetime/);
  interrupt = false;
  const answer = player.place(frames, 1.5, "right");
  assert.ok(!("type" in answer));
  assert.equal(answer[0]!.at.position.x, 0.75);
});

test("unread body root or carried holder returns open instead of silent placeholder pose", () => {
  const source = partedLoad();
  // Crate (body 1) moves on [0, 1] and is carried by floor/carrier (body 0) on [0, 0.5].
  // Marking body 1's root unread on [0, 1] must return open on body 1's frame.
  const crateFrame = [linkFrame(1, 0)];
  const unreadRoot: IAutoMovieStagedMotion = {
    ...source.motion,
    unread: [{ body: 1, root: true, coordinates: new Int32Array(0), interval: { start: 0, end: 1 } }],
  };
  const rootBlocked = prepareFramePlayer(createContext({ ...source, motion: unreadRoot }, null), crateFrame)
    .place(crateFrame, 0.25, "right");
  assert.ok("type" in rootBlocked && rootBlocked.type === "open", "unread moving root must not clear frame placement");

  // Positive control: unread only on [0.5, 1] still places cleanly on [0, 0.5) and blocks on [0.5, 1].
  const partialUnread: IAutoMovieStagedMotion = {
    ...source.motion,
    unread: [{ body: 1, root: true, coordinates: new Int32Array(0), interval: { start: 0.5, end: 1 } }],
  };
  const partialPlayer = prepareFramePlayer(createContext({ ...source, motion: partialUnread }, null), crateFrame);
  assert.ok(!("type" in partialPlayer.place(crateFrame, 0.25, "right")));
  const blockedSecondHalf = partialPlayer.place(crateFrame, 0.75, "right");
  assert.ok("type" in blockedSecondHalf && blockedSecondHalf.type === "open");

  // Carrier unread check: when body 0 actively holds body 1 via relation 0 on [0, 0.5] and releases it
  // to a free placement on [0.5, 1], marking body 0's root unread must block placing body 1 on [0, 0.5)
  // while still allowing body 1 on [0.5, 1] once released.
  const crateBody = source.motion.bodies[1]!;
  const heldPlacements = [
    { ...crateBody.placements[0]!, type: "held" as const, relation: 0, body: 0, link: 0 },
    { ...crateBody.placements[1]!, type: "free" as const },
  ];
  const carrierUnread: IAutoMovieStagedMotion = {
    ...source.motion,
    bodies: [source.motion.bodies[0]!, { ...crateBody, placements: heldPlacements }],
    unread: [{ body: 0, root: true, coordinates: new Int32Array(0), interval: { start: 0, end: 1 } }],
  };
  const carrierPlayer = prepareFramePlayer(createContext({ ...source, motion: carrierUnread }, null), crateFrame);
  const heldBlocked = carrierPlayer.place(crateFrame, 0.25, "right");
  assert.ok("type" in heldBlocked && heldBlocked.type === "open", "unread active carrier must block carried body placement");
  // Positive control: after release at t=0.5, body 1 is no longer held by body 0.
  assert.ok(!("type" in carrierPlayer.place(crateFrame, 0.75, "right")));

  // Chain coordinate unread check: unread coordinate 0 on crate blocks distal link 2 while leaving root link 0 readable.
  const coordUnread: IAutoMovieStagedMotion = {
    ...source.motion,
    unread: [{ body: 1, root: false, coordinates: Int32Array.of(0), interval: { start: 0, end: 1 } }],
  };
  const tipFrame = [linkFrame(1, 2)];
  const coordBlocked = prepareFramePlayer(createContext({ ...source, motion: coordUnread }, null), tipFrame)
    .place(tipFrame, 0.25, "right");
  assert.ok("type" in coordBlocked && coordBlocked.type === "open", "unread ancestor joint coordinate must block distal link frame");
  assert.ok(!("type" in prepareFramePlayer(createContext({ ...source, motion: coordUnread }, null), crateFrame)
    .place(crateFrame, 0.25, "right")));
});

test("delayClock prepares its time index once before the first delayed read and skips prep when undemanded", (): void => {
  const played = playStated({
    end: 1,
    instants: { turns: 0.1 },
    statements: [],
    bodies: [{
      id: "cart",
      rig: BLOCK,
      place: {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, 0.1, 1),
        coefficients: Float64Array.of(
          0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0.1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ),
      },
    }],
  });
  let instantReads = 0;
  let eventReads = 0;
  const motion: IAutoMovieStagedMotion = {
    ...played.motion,
    get instants() {
      ++instantReads;
      return played.motion.instants;
    },
    get events() {
      ++eventReads;
      return played.motion.events;
    },
  };
  const plainFrames: readonly IAutoMovieResolvedFrame[] = [linkFrame(0, 0)];
  const plainPlayer = prepareFramePlayer(createContext({ ...played, motion }, null), plainFrames);
  assert.equal(instantReads, 0);
  assert.equal(eventReads, 0);
  for (let i = 0; i < 8; ++i) {
    const placed = plainPlayer.place(plainFrames, i / 8, "right");
    assert.ok(!("type" in placed));
  }
  assert.equal(instantReads, 0);
  assert.equal(eventReads, 0);

  const delayedFrames: readonly IAutoMovieResolvedFrame[] = [{
    type: "derived",
    rule: { type: "delayed", frame: { type: "body", body: "cart" }, seconds: 0.2 },
    of: [linkFrame(0, 0)],
    bodies: Int32Array.of(0),
    statements: new Int32Array(0),
    moment: -1,
  }];
  const delayedPlayer = prepareFramePlayer(createContext({ ...played, motion }, null), delayedFrames);
  // Prepared once during prepareFramePlayer before the first read.
  assert.equal(instantReads, 1);
  assert.equal(eventReads, 1);
  for (let i = 0; i < 16; ++i) {
    const side = i % 2 === 0 ? "right" : "left";
    const placed = delayedPlayer.place(delayedFrames, 0.3, side);
    assert.ok(!("type" in placed));
    assert.equal(placed[0]!.velocity!.linear.x, side === "right" ? -1 : 1);
  }
  // Zero rebuilds across all 16 reads.
  assert.equal(instantReads, 1);
  assert.equal(eventReads, 1);
});

test("prepareFramePlayer places simulated loose-site frames and reports open when unsimulated (#8048)", (): void => {
  const cordRig: IAutoMovieRig = {
    type: "rig",
    id: "hanging-cord",
    materials: [{ id: "hemp", friction: 0.5 }],
    links: [{ id: "root", mass: null, solids: [] }],
    loose: [{
      type: "cord",
      id: "cord",
      closed: false,
      rest: Float64Array.of(0, 0, 0, 0.2, 0, 0),
      fixed: [{ link: "root", points: Uint32Array.of(0) }],
      material: "hemp",
      parts: ["cord"],
      radius: 0.005,
      density: 0.2,
      stretch: 2000,
      bend: 1e-4,
      twist: 1e-4,
      damping: 0.1,
    }],
    sites: [{
      id: "tip",
      on: { type: "loose", id: "cord", points: [{ index: 1, weight: 1 }], rotation: { x: 0, y: 0, z: 0, w: 1 } },
      surface: { type: "point" },
    }],
  };
  const played = playStated({
    end: 0.2,
    bodies: [{ id: "rope", rig: cordRig, place: [0, 1, 0], fixed: true }],
    statements: [],
  });
  const looseFrame: IAutoMovieResolvedFrame = {
    type: "loose",
    body: 0,
    site: 0,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  // Positive control: simulated loose block on body 0 with tip sagging from y=0 to y=-0.05 in root frame (world y=0.95 < 0.999).
  const simulatedMotion: IAutoMovieStagedMotion = {
    ...played.motion,
    bodies: [{
      ...played.motion.bodies[0]!,
      loose: [{
        part: 0,
        link: 0,
        interval: { start: 0, end: 0.2 },
        step: 0.1,
        points: 2,
        places: Float32Array.of(
          0, 0, 0, 0.2, 0, 0,
          0, 0, 0, 0.193, -0.05, 0,
          0, 0, 0, 0.173, -0.1, 0,
        ),
        speeds: Float32Array.of(
          0, 0, 0, 0, -0.5, 0,
          0, 0, 0, -0.14, -0.5, 0,
          0, 0, 0, -0.26, -0.5, 0,
        ),
        error: 0,
        depth: 0,
      }],
    }],
  };
  const simPlayer = prepareFramePlayer(createContext({ ...played, motion: simulatedMotion }, null), [looseFrame]);
  const placed = simPlayer.place([looseFrame], 0.1, "right");
  assert.ok(!("type" in placed), "simulated loose site must place instead of returning open/untested");
  assert.ok(placed[0]!.at.position.y < 0.999 && placed[0]!.at.position.y > 0.9, `expected sagging tip near 0.95, got ${placed[0]!.at.position.y}`);

  // Negative control: unsimulated motion (no loose block) must still report open/missing loose points.
  const unsimPlayer = prepareFramePlayer(createContext(played, null), [looseFrame]);
  const missing = unsimPlayer.place([looseFrame], 0.1, "right");
  assert.ok("type" in missing && missing.type === "open", "unsimulated loose site must remain open");
});
