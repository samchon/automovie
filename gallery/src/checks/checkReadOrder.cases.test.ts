import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SCENES } from "../scenes/SCENES";
import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { SceneBuild } from "../scenes/data/SceneBuild";
import { TakeCompute } from "../takes/package/TakeCompute";
import { takeEntityMotion } from "../takes/package/takeEntityMotion";
import type { ITake } from "../takes/structures/ITake";
import { checkReadOrder } from "./checkReadOrder";
import type { checkSceneTakes } from "./checkSceneTakes";
import type { compareReadOrders } from "./compareReadOrders";
import { sceneChecks } from "./sceneChecks";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** A hinge that turns steadily and changes its segment at two seconds. */
function hinge(seconds: number): IAutoMovieVector3 {
  return { x: seconds, y: seconds < 2 ? 0 : 1, z: -0 };
}

function verdict(read: (seconds: number) => unknown, edges?: readonly number[]): string | null {
  return checkReadOrder.judge("fixture", new Map([["hinge", { read, edges }]]), 3);
}

/**
 * 1. A reader that depends on its second alone passes.
 * 2. A reader that adds a little at each call fails, and the verdict names the
 *    scene, the channel, the order, the second and the read before it.
 * 3. A reader that returns the same storage each time is not misled into a
 *    pass or a failure: the steady one passes and the accumulating one fails.
 * 4. A reader that keeps the segment it entered fails at the cut, between the
 *    two seconds that only the declared edge visits.
 * 5. Negative zero is not zero.
 */
describe("the read order check", () => {
  test("passes a reader that depends on its second alone", () => {
    assert.equal(verdict(hinge, [2]), null);
  });

  test("fails a reader that accumulates over its calls", () => {
    let calls: number = 0;
    const failure: string | null = verdict((seconds) => ({ ...hinge(seconds), x: seconds + 1e-12 * ++calls }));
    assert.match(failure ?? "", /^fixture: hinge differs .* in backward order at \S+ s, read after \S+ s$/);
  });

  test("copies a reading before its storage is written again", () => {
    const steady: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.equal(verdict((seconds) => Object.assign(steady, hinge(seconds))), null);
    const drifting: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.match(verdict((seconds) => {
      drifting.x += seconds;
      return drifting;
    }) ?? "", /hinge differs/);
  });

  test("fails at the cut a reader that keeps the segment it entered", () => {
    let entered: boolean = false;
    const failure: string | null = verdict((seconds) => {
      entered ||= seconds > 2;
      return { ...hinge(seconds), y: entered ? 1 : 0 };
    }, [2]);
    assert.match(failure ?? "", /in backward order at 2 s, read after 2\.000001 s$/);
  });

  test("tells negative zero from zero", () => {
    const seen: Set<number> = new Set();
    assert.match(verdict((seconds) => {
      if (seen.has(seconds)) return -0;
      seen.add(seconds);
      return 0;
    }) ?? "", /hinge differs/);
  });

  test("excuses a declared channel only while it depends on the order", () => {
    let calls: number = 0;
    const counting: ReadonlyMap<string, compareReadOrders.IChannel> = new Map([["cloth", { read: () => ++calls }]]);
    const excuse: checkReadOrder.IException = { scene: "fixture", channel: "cloth", reason: "a fixture" };
    assert.equal(checkReadOrder.judge("fixture", counting, 1, [excuse]), null);
    assert.match(checkReadOrder.judge("another", counting, 1, [excuse]) ?? "", /cloth differs/);
    const steady: ReadonlyMap<string, compareReadOrders.IChannel> = new Map([["cloth", { read: hinge }]]);
    assert.match(checkReadOrder.judge("fixture", steady, 1, [excuse]) ?? "", /remove it from/);
  });
});

/** The scene verdict reads a played performance in every order, unasked. */
test("the scene verdict fails a performance whose sample depends on its last read", () => {
  const { act, person } = SceneBuild;
  const composition: IPlaygroundComposition = {
    version: 3,
    seed: "read-order",
    performers: [person("actor", "m1", 0, 0, 0, [act("stand", { hold: 0.5 })])],
    mutuals: [],
  };
  let prepared: IAutoMoviePerformanceReader | undefined;
  const baked = TakeCompute.take(composition, SCENE_FPS, (built) => {
    prepared = built;
  });
  assert(prepared !== undefined && "track" in baked);
  const performance: IAutoMoviePerformanceReader = prepared;
  const shown: ITake = baked;
  // No named check reads a job of this id, so the verdict is the order's and that nothing else judged it.
  const scene = SCENES[0]!;
  const job: checkSceneTakes.ITakeJob = { id: "read-order", index: 0, label: "read order" };
  const result: checkSceneTakes.IResult = {
    success: true,
    value: { scene, take: scene.takes[0]!, composition, performance, baked },
  };
  assert.equal(sceneChecks.judge(compiler, job, result), "read-order \"read order\": no check in sceneChecks.CHECKS judged anything of this take");

  const originalRead = performance.read.bind(performance);
  /** The verdict on a reader whose sample is changed by the second it was read at before. */
  function remembering(
    change: (sample: IAutoMoviePerformanceReader.ISample, previous: number) => IAutoMoviePerformanceReader.ISample,
  ): string {
    let last: number = 0;
    const drifted: IAutoMoviePerformanceReader = Object.create(performance, {
      read: {
        value: (instant: IAutoMoviePerformanceReader.IInstant) => {
          const result = originalRead(instant);
          const previous: number = last;
          last = instant.filmSecond;
          return result.success ? { ...result, value: change(result.value, previous) } : result;
        },
      },
    });
    return sceneChecks.judge(compiler, job, {
      success: true,
      value: { scene, take: scene.takes[0]!, composition, performance: drifted, baked: shown },
    }) ?? "";
  }
  assert.match(
    remembering((sample, previous) => ({
      ...sample,
      performers: sample.performers.map((actor) => ({
        ...actor,
        root: { ...actor.root, position: { ...actor.root.position, x: actor.root.position.x + previous * 1e-3 } },
      })),
    })),
    /^Read order: \S+: performer:actor differs .* in backward order/,
  );
  // A row the check reads only because the sample returns it.
  assert.match(
    remembering((sample, previous) => ({
      ...sample,
      performers: sample.performers.map((actor) => ({
        ...actor,
        travel: [{ joint: "lid", channel: "turn", unit: "deg", value: previous, rate: null, driven: true }],
      })),
    })),
    /^Read order: \S+: performer:actor differs .* in backward order/,
  );
  // So is everything beside the performers.
  assert.match(
    remembering((sample, previous) => ({
      ...sample,
      groupContacts: [{
        group: 0,
        contact: 0,
        a: { point: { x: previous, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        b: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: -1, z: 0 } },
        gap: previous,
      }],
    })),
    /^Read order: \S+: sample differs .* in backward order/,
  );
});

/** Every played entity study, read from one preparation with its cue edges. */
describe("entity studies read the same in every order", () => {
  const studies = SCENES.filter(({ id, composition }) =>
    sceneChecks.PLAYED.includes(id) && composition?.entityMotion !== undefined);

  test("some study is read", () => {
    assert(studies.length > 0);
  });

  for (const { id, composition } of studies)
    test(id, () => {
      const motion = composition!.entityMotion!;
      const { record, live } = takeEntityMotion(composition!, motion, TakeCompute.PROP, false);
      const recorded = record(SCENE_FPS);
      assert(recorded.success, id);
      assert(live.size > 0, `${id} has no live reader`);
      const cues: number[] = recorded.value.timeline.tracks.flatMap(({ spans }) =>
        spans.flatMap(({ from, to, events }) => [from, to, ...events.map(({ seconds }) => seconds)]));
      const channels = new Map([...live].map(([name, read]) => [name, { read, edges: cues }] as const));
      assert.equal(checkReadOrder.judge(id, channels, motion.end), null);
    });
});
