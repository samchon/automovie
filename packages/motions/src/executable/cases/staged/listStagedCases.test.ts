import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { measured } from "../../../internal/statement/measured";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { playActs } from "../../../internal/test/staging/playActs";
import { misnamed } from "../../../internal/test/staging/misnamed";
import { stageMoments } from "../../../internal/test/staging/stageMoments";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { inspectStages } from "./inspectStages";
import { listStagedCases } from "./listStagedCases";

/** Share the requested families between the name check and the case checks in this suite. */
function gallery(load: typeof listStagedCases.family) {
  const loaded = new Map<string, ReturnType<typeof load>>();
  return (family: string) => {
    const known = loaded.get(family);
    if (known) return known;
    const cases = load(family);
    loaded.set(family, cases);
    return cases;
  };
}

test.each([8, 16])("Skip discarded gallery poses and prove actual staged construction counts for %i families", async (count) => {
  const names = Array.from({ length: count }, (_, i) => `family${i}`);
  const calls: string[] = [];
  const select = gallery(async (name) => {
    calls.push(name);
    return [];
  });
  assert.deepEqual(calls, []);
  const first = await select(names[0]!);
  assert.deepEqual(calls, [names[0]]);
  await select(names[count - 1]!);
  assert.equal(await select(names[0]!), first);
  assert.deepEqual(calls, [names[0], names[count - 1]]);
});

test.each([8, 16])("one phone contact per key for %i alternating or repeated taps", async (count) => {
  const { thumbVoices } = await import("./fingerCases");
  for (const alternating of [true, false, true]) {
    let reads = 0;
    const keys = Array.from({ length: count }, (_, i) => {
      const key = [alternating && i % 2 === 0 ? "left" : "right", i, -i] as const;
      Object.defineProperty(key, 1, { get() { ++reads; return i; } });
      return key;
    });
    const { voices } = thumbVoices(keys);
    assert.equal(reads, count);
    assert.deepEqual(voices.map(({ id }) => id), alternating ? ["left thumb", "right thumb"] : ["right thumb"]);
    for (const { id, sites } of voices) {
      const start = alternating && id === "right thumb" ? 1 : 0;
      const stride = alternating ? 2 : 1;
      assert.equal(sites.length, count / stride);
      for (const [order, { on, when, lasts }] of sites.entries()) {
        const i = start + stride * order;
        assert.ok(on.type === "offset");
        assert.deepEqual(on.shift, { x: i, z: -i });
        assert.equal(when, order === 0 ? 0.28 + start * 0.3 : stride * 0.3 - 0.09);
        assert.equal(lasts, 0.09);
      }
    }
  }
});

test.each([8, 16])("directional flight stores no unused yaw in %i spans", async (spans) => {
  const { circled } = await import("./airCases");
  const marks = circled({ radius: 300, degrees: 60, seconds: 6, spans });
  assert.equal(marks.length, spans + 1);
  assert.equal(marks.filter((mark) => Object.hasOwn(mark, "yaw")).length, 0);
  assert.equal(marks.at(-1)!.at, 6);
});

describe("Uses of the acts", (): void => {
  const families: readonly string[] = listStagedCases.families();
  const cases = gallery(listStagedCases.family);
  const { compiler } = useStageCompiler();
  const inspected: AutoMovieCompiler = inspectStages(compiler);

  test("Qualify relative surface positions against a rescaled wipe", async () => {
    const wipes = await cases("wipe");
    const ends: number[][] = [];
    for (const [size, width] of [["narrow", 0.2], ["wide", 0.4], ["narrow", 0.2]] as const) {
      const input = wipes.find(({ name }) => name === "surface-wipe-" + size)!.stage(UNLIKE_PEOPLE[0]);
      const rig = input.bodies.find(({ id }) => id === "table")!.rig;
      assert.ok(rig.type === "rig");
      const patch = rig.sites!.find(({ id }) => id === "top")!.surface;
      assert.ok(patch.type === "patch");
      const xs = patch.outline.map(({ x }) => x);
      const edges = [Math.min(...xs), Math.max(...xs)];
      assert.equal(edges[1]! - edges[0]!, width);
      const played = playActs(input);
      const top = played.frame("table", "top", 0).position;
      const actual = [1, 2].map((second, i) => {
        const tip = played.frame("arm", "tip", second).position;
        assertNear(tip.x - top.x, edges[i]!, "edge", 0.001);
        assertNear(tip.y, top.y, "height", 0.001);
        assertNear(tip.z, top.z, "depth", 0.001);
        return tip.x - top.x;
      });
      ends.push(actual);
    }
    assert.deepEqual(ends[2], ends[0]);
    for (const side of [0, 1]) assert.ok(Math.abs(ends[1]![side]! - ends[0]![side]!) > 0.001);
  });

  test("Preserve material surface edits across motion continuations", () => {
    const ids = ["snow", "dent", "foam", "soil"];
    const stamp = placeBox({ id: "stamp", mass: null, at: { x: -1, y: 0.06, z: 0 },
      half: { x: 0.1, y: 0.05, z: 0.1 } });
    const tool = placeBox({ id: "tool", mass: 1, at: { x: -0.5, y: 0.06, z: 0 },
      half: { x: 0.05, y: 0.05, z: 0.05 }, velocity: { x: 1, y: 0, z: 0 } });
    const bed = (depth: number): IAutoMovieStagingBody => ({
      ...GROUND, layers: ids.map((id, i) => ({
        id, on: "box", repose: 35, by: [{ body: id === "dent" ? "stamp" : "tool" }],
        ...(id === "soil" ? { lays: [{
          during: during(STAGE_START, at("start", 0.4)), at: onPart("tool", "bottom"), radius: 0.12, volume: 0.001,
        }] } : {}),
        material: { id, name: null, metallic: 0, roughness: 1, opacity: 1, baseColorTexture: null,
          emissive: null, baseColor: { r: 1, g: 1, b: 1, a: null, hex: null } },
        patches: [{ depth: i === 2 ? depth : 0.04 }],
      })),
    });
    const stage = (bodies: readonly IAutoMovieStagingBody[]): IAutoMovieStaging => ({
      type: "staging", id: "surface", gravity: { x: 0, y: 0, z: 0 }, clearance: null, bodies,
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, end: at("close"), statements: stageMoments(1),
    });
    const run = (depth: number, session = compiler().staging) => {
      const first = session.motion({ staging: stage([bed(depth), tool, stamp]) });
      assert.ok(first.success);
      const { start: _bed, ...floor } = bed(0.03);
      const { start: _tool, ...traveller } = tool;
      const { start: _stamp, ...dent } = stamp;
      const next = session.motion({
        staging: stage([traveller, floor, dent]), continues: { motion: first.value, second: 0.5 },
      });
      assert.ok(next.success);
      const { history, layers } = next.value;
      assert.ok(history);
      assert.equal(history.second, 0.5);
      assert.deepEqual(history.bodies, [1, 0, 2]);
      const soil = history.motion.layers?.find(({ id }) => id === "soil");
      assert.deepEqual(soil?.lays.map(({ from, interval, volume }) => [from, interval, volume]),
        [[{ body: 1, link: 0 }, { start: 0, end: 0.4 }, 0.001]]);
      assert.deepEqual(history.motion.layers?.map(({ id, body, by, patches }) =>
        [id, body, by, patches[0]!.depth]), ids.map((id, i) => [id, 0, [{ body: i === 1 ? 2 : 1, link: 0 }], i === 2 ? depth : 0.04]));
      assert.deepEqual(layers?.map(({ id, body, by }) => [id, body, by]),
        ids.map((id) => [id, 1, [{ body: id === "dent" ? 2 : 0, link: 0 }]]));
      return history;
    };
    const original = run(0.03);
    const independent = withStageCompiler.fresh(() => run(0.03, withStageCompiler.current()!.staging));
    assert.notEqual(independent.motion, original.motion);
    assert.deepEqual(independent, original);
    assert.deepEqual(run(0.03), original);
    assert.notDeepEqual(run(0.02), original);
    assert.deepEqual(run(0.03), original);
  });

  test("Keep both impact sides observable after adding an unrelated leader", () => {
    const edge = at("start", 0.5);
    const rate = { type: "rate", of: { type: "distance", from: onPart("ground", "top"), to: onPart("box") } } as const;
    const box = (id: string, x: number, mass: number | null) => placeBox({
      id, mass, at: { x, y: 0.05, z: 0 }, half: { x: 0.05, y: 0.05, z: 0.05 },
    });
    const run = (led: boolean) => {
      const played = playActs({
        seconds: 1, gravity: 0, bodies: [GROUND, box("box", 0, 1), box("lead", 6, null), box("other", 6.25, 1)],
        statements: [
          { type: "relation", id: "rest", a: onPart("ground", "top"), b: facing(onPart("box", "bottom")),
            meet: "frames", during: during(STAGE_START, edge), end: { over: 0, speed: 40, speedTolerance: 0.001 } },
          ...(led ? [{ type: "relation", id: "other hold", a: shifted(onPart("lead"), { x: 0.25 }), b: onPart("other"),
            meet: "frames", during: during(STAGE_START, null), lead: 1 } as const] : []),
          { ...measured("arrival", during(STAGE_START, edge), rate, { most: 0.001 }, 0.001), required: true },
          { ...measured("departure", during(edge, null), rate, { least: 39.999 }, 0.001), required: true },
          { type: "choice", id: "before", at: edge, groups: [
            { id: "still", when: { type: "within", measure: rate, within: { most: 0.001 }, tolerance: 0.001 },
              statements: [{ type: "instant", id: "chosen", at: { type: "second", second: 0.75 } }] },
          ] },
        ],
      });
      const index = played.motion.relations.findIndex(({ statement }) => statement.path[0] === "rest");
      assert.ok(index >= 0);
      const rates = (["left", "right"] as const).map((side) => {
        const sample = played.reader.read({ second: 0.5, side, rates: true });
        assert.equal(sample.relations.includes(index), side === "left");
        const state = sample.bodies[1]!;
        assert.ok(state.type === "present" && state.velocities);
        return state.velocities[1]!;
      });
      assertNear(rates[0]!, 0, "arrival", 0.001);
      assertNear(rates[1]!, 40, "departure", 0.001);
      assert.equal(played.second("before/still/chosen"), 0.75);
      for (const id of ["arrival", "departure"]) {
        const goal = played.report.statements.find(({ statement }) => statement.path[0] === id);
        assert.ok(goal?.answers.length && goal.answers.every(({ outcome }) => outcome.type === "met"), id);
      }
      const events = played.motion.events.filter(({ statement }) => statement.path[0] === "rest");
      assert.ok(events.some(({ kind, second }) => kind === "end" && second === 0.5));
      return { rates, events };
    };
    assert.deepEqual(run(true), run(false));
  });

  test("each has a name of its own", async () => {
    const names = new Set<string>();
    const repeated: string[] = [];
    for (const family of await Promise.all(families.map(cases)))
      for (const { name } of family)
        if (names.has(name)) repeated.push(name);
        else names.add(name);
    assert.deepEqual(repeated, []);
  });

  test.each(families)("every case of the family %s states a contact, a goal, a way or a condition, and names what is in reach", async (family) => {
    const rows = await cases(family);
    const read = withStageCompiler(inspected, () => rows.map(({ name, stage }) => {
      const { statements, seconds } = stage(UNLIKE_PEOPLE[0]);
      return { name, finished: statesOutcome(statements), faults: [...new Set(misnamed([...stageMoments(seconds), ...statements]))] };
    }));
    assert.deepEqual(read.filter(({ finished }) => !finished).map(({ name }) => name), []);
    assert.deepEqual(read.filter(({ faults }) => faults.length > 0).map(({ name, faults }) => [name, faults]), []);
  });
});
