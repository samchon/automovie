import type { IAutoMovieStagedEvent, IAutoMovieStagedMotion, IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { SLIDING_COMPILATION } from "../test/SLIDING_COMPILATION";
import { readJoin } from "./readJoin";

test("a join gives the state at its second and reads no event of the motion, however many there are", (): void => {
  for (const count of [0, 4, 400]) {
    let reads: number = 0;
    const events: readonly IAutoMovieStagedEvent[] = Array.from({ length: count }, (_, index): IAutoMovieStagedEvent => ({
      get second(): number {
        ++reads;
        return (2 * index) / count;
      },
      statement: { path: ["meet"], passes: [] }, kind: "instant", bodies: Int32Array.of(0),
      relation: -1, normal: null, point: null, impulse: null, speed: null,
    }));
    const motion: IAutoMovieStagedMotion = { ...SLIDING_COMPILATION.motion, events };
    // The block slides a metre in two seconds, and a second behind the end gives the state there.
    for (const { second, metres, findings } of [
      { second: 1, metres: 0.5, findings: [] },
      { second: 5, metres: 1, findings: [["range", "continues", "second"]] },
    ]) {
      const joined: ReturnType<typeof readJoin> = readJoin({ motion, second });
      const sample: IAutoMovieStagedSampleBody = joined.state!.bodies[0]!.sample;
      assert.ok(sample.type === "present");
      assert.ok(Math.abs(sample.frames[0]! - metres) < 1e-12, `${second} s`);
      assert.deepEqual(joined.findings.map(({ kind, segments }) => [kind, ...segments]), findings);
    }
    assert.equal(reads, 0, `${count} events`);
  }
});
