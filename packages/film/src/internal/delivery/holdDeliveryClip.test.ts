import type { IAutoMovieExportSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";

describe("holdDeliveryClip", (): void => {
  const { holdDeliveryClip } = AutoMovieFilmOperations.transport();

  test("holds the last value past the end and makes the end a key", (): void => {
    const reads: string[] = [];
    // x = t^2 for one second. The keys of the first channel go on past the end.
    const clip: IAutoMovieExportSource.IClip = {
      id: "run",
      duration: 1,
      channels: [
        {
          source: ["model", "m"],
          path: "translation",
          interpolation: "CUBICSPLINE",
          times: [0, 0.5, 1, 1.5],
          derivative: (t: number): number[] => [2 * t, 0, 0],
        },
        { source: ["model", "m"], path: "scale", interpolation: "sampled", times: [] },
      ],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        reads.push(t + side);
        return [[t * t, 0, 0], [1, 1, 1]];
      },
    };
    const held: IAutoMovieExportSource.IClip = holdDeliveryClip(clip, 3);
    assert.equal(held.id, "run");
    assert.equal(held.duration, 3);
    const [move, size]: readonly IAutoMovieExportSource.IChannel[] = held.channels!;
    assert.deepEqual([move!.times, size!.times], [[0, 0.5, 1], [1]]);
    assert.equal(size!.derivative, undefined);

    const instants: [number, "before" | "at" | "after"][] =
      [[0.5, "after"], [1, "before"], [1, "at"], [1, "after"], [2, "before"], [3, "at"]];
    assert.deepEqual(
      instants.map(([t, side]: [number, "before" | "at" | "after"]): number => {
        const rows: ReturnType<NonNullable<IAutoMovieExportSource.IClip["sample"]>> = held.sample!(t, side);
        assert.ok(!("domain" in rows));
        return rows[0]![0]!;
      }),
      [0.25, 1, 1, 1, 1, 1],
    );
    // Nothing past the end of the evaluator is asked of it.
    assert.deepEqual(reads, ["0.5after", "1before", "1at", "1at", "1at", "1at"]);

    // The rate into the last key is the clip's. The rate out of it is a rest.
    assert.deepEqual(Array.from(move!.derivative!(1, "before")), [2, 0, 0]);
    assert.deepEqual(Array.from(move!.derivative!(1, "after")), [0, 0, 0]);
    assert.deepEqual(Array.from(move!.derivative!(3, "before")), [0, 0, 0]);
  });
});
