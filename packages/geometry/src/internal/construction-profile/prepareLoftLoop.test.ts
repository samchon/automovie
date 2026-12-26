import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieConstructionLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLoftLoop } from "./prepareLoftLoop";

/** A square of a half width with its corners marked. */
const square = (half: number): IAutoMovieConstructionLoft.IKnot[] =>
  ([[1, 1, "a"], [-1, 1, "b"], [-1, -1, "c"], [1, -1, "d"]] as const).map(([x, y, mark]) =>
    ({ point: [x * half, y * half], corner: true, mark }));

test("the order of the stations and phases changes no point of a guided loop", (): void => {
  const loop: IAutoMovieConstructionLoft.ILoop = {
    name: "skin",
    sections: [[0, 0.1], [1, 0.3], [2, 0.2]].map(([station, half]) => ({ station: station!, outline: square(half!) })),
    guides: [{ mark: "a", points: [{ station: 0.5, point: [0.25, 0.3] }] }],
  };
  const stations: readonly number[] = [0, 500, 1000, 1000.5, 2000];
  const { kept, fresh } = readEveryOrder(
    () => {
      const prepared = prepareLoftLoop(loop);
      assert.ok(typeof prepared !== "string", String(prepared));
      return ([station, corner]) => {
        const phase: number = prepared.corners[corner!]!;
        return prepared.at(station!, phase, phase);
      };
    },
    stations.flatMap((station) => [0, 1, 2, 3].map((corner) => [station, corner] as const)),
  );
  assert.deepEqual(kept, fresh);
  // The marked corner passes its guide, in millimetres, whatever station was read before.
  const passes = (kept.drawn!.slice(4, 8)).some(([curve]) =>
    Math.abs(curve!.p[0] - 250) <= 1e-9 && Math.abs(curve!.p[1] - 300) <= 1e-9);
  assert.ok(passes);
});
