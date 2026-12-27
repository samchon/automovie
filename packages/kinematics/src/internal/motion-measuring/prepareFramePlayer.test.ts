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
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import { linkFrame } from "../staging-reporting/linkFrame";
import { partedLoad } from "../test/partedLoad";
import { playStated } from "../test/playStated";
import { createContext } from "./createContext";
import { prepareFramePlayer } from "./prepareFramePlayer";

const BLOCK: IAutoMovieRig = {
  type: "rig",
  id: "block",
  materials: [],
  sites: [],
  links: [{ id: "body", mass: null, solids: [] }],
};

describe("prepareFramePlayer caching and bounded heldCache guards", (): void => {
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

    let prepareCalls: number = 0;
    let readCalls: number = 0;
    const origPrepare = AutoMovieKinematicsMotionPlaying.prepare.bind(AutoMovieKinematicsMotionPlaying);
    const spy = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare").mockImplementation((args) => {
      ++prepareCalls;
      const res = origPrepare(args);
      if (!res.success) return res;
      const origReader = res.value;
      return {
        ...res,
        value: {
          read: (req) => {
            ++readCalls;
            return origReader.read(req);
          },
          batch: origReader.batch.bind(origReader),
        },
      };
    });

    try {
      const player = prepareFramePlayer(createContext(played, null), frames);
      assert.equal(prepareCalls, 1);

      const n: number = 16;
      for (let i: number = 0; i < n; ++i) {
        const res = player.place(frames, (2 * i) / n, "right");
        assert.ok(Array.isArray(res), "expected placed frames");
      }
      // Exactly N current-time sweeps + 1 held-time sweep (canonical held frame cached!).
      assert.equal(readCalls, n + 1, `expected ${n + 1} reader.read calls, got ${readCalls}`);

      // Out-of-range held moment performs zero recursive sweeps.
      const beforeOor: number = readCalls;
      const oorHeld: IAutoMovieResolvedFrameDerived = {
        ...canonicalHeld,
        moment: 999,
      };
      const oor = player.place([oorHeld], 0.5, "right");
      assert.ok(!Array.isArray(oor) && "type" in oor && oor.type === "open");
      assert.equal(readCalls, beforeOor, "out-of-range held moment must do 0 sweeps");

      // Non-canonical fresh held frames are NOT cached in heldCache (prevents unbounded strong Map retention).
      const freshHeld: IAutoMovieResolvedFrameDerived = { ...canonicalHeld };
      const beforeFresh: number = readCalls;
      player.place([freshHeld], 0.25, "right");
      const afterFirstFresh: number = readCalls;
      player.place([freshHeld], 0.5, "right");
      const afterSecondFresh: number = readCalls;
      // Each non-canonical read sweeps both held time and current time (2 reads each), proving freshHeld was NOT inserted into heldCache!
      assert.equal(afterFirstFresh - beforeFresh, 2);
      assert.equal(afterSecondFresh - afterFirstFresh, 2);
    } finally {
      spy.mockRestore();
    }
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
