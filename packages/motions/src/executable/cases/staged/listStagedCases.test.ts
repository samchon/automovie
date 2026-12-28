import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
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
