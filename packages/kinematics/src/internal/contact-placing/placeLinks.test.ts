import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { SIX_LEGGED_RIG } from "../test/SIX_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { relateBodies } from "../test/relateBodies";
import { placeLinks } from "./placeLinks";
import { placeSide } from "./placeSide";

test("a link is placed by the curves from the root to it, and no other joint is read", (): void => {
  const { staging, schedule } = relateBodies({ bodies: [{ rig: SIX_LEGGED_RIG }], relations: [], end: 1 });
  const { rig } = staging.bodies[0]!;
  const read: Set<number> = new Set();
  const line = (kind: IAutoMovieStagedCurve["kind"], ...values: readonly number[]): IAutoMovieStagedCurve => ({
    kind, width: ({ scalar: 1, place: 3, attitude: 4 } as const)[kind], times: Float64Array.of(0, 1), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  });
  const pieces: IAutoMovieResolvedPieces = {
    body: 0, interval: { start: 0, end: 1 }, holder: -1, still: new Float64Array(rig.coordinates.length),
    coordinates: rig.coordinates.map((_, index) => {
      const curve: IAutoMovieStagedCurve = line("scalar", 10 + index);
      return { ...curve, get coefficients() { read.add(index); return curve.coefficients; } };
    }),
    place: line("place", 0, 2, 0), attitude: line("attitude", 0, 0, 0, 1),
  };
  const placed = (link: number) => acceptStaged(placeLinks({ staging, schedule, pieces: [pieces] }, 0, [link], 0.5));

  assert.deepEqual(placed(0).links[0]!.position, { x: 0, y: 2, z: 0 });
  assert.equal(read.size, 0);
  const transform = { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const props = { staging, schedule, pieces: [pieces] };
  const frame = { type: "fixed" as const, body: 0, link: 0, site: -1, transform };
  assert.deepEqual(acceptStaged(placeSide(props, frame, 0.5)).position, { x: 1, y: 2, z: 0 });
  assert.deepEqual(acceptStaged(placeSide(props, { ...frame, body: -1 }, 0.5)), transform);
  const cycle = placeSide(props, frame, 0.5, [0]);
  assert.ok(!cycle.success);
  assert.equal(cycle.errors[0]!.kind, "conflict");
  const lower: number = rig.links.findIndex(({ id }) => id === "lower-2");
  const [knee, hip] = [rig.links[lower]!, rig.links[rig.links[lower]!.parent]!].map(({ first }) => first);
  const { values, links } = placed(lower);
  assert.deepEqual([...read].sort((a, b) => a - b), [hip!, knee!].sort((a, b) => a - b));
  assert.deepEqual([values[hip!], values[knee!]], [10 + hip!, 10 + knee!]);
  // The upper part is 0.5 m long and turns down from the level by its hip.
  assert.ok(Math.abs(links[0]!.position.y - (2 - 0.5 * AutoMovieGeometryMath.sin(((10 + hip!) * Math.PI) / 180))) < 1e-12);
});
