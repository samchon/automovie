import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MET } from "../pose-solve/MET";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { leastApart } from "./leastApart";

test("two solved seconds stay so far apart that what a solve leaves open passes no limit of acceleration", (): void => {
  const turn = { id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: 0 } as const;
  const joints = [{ length: 1, freedom: { ...turn, acceleration: 6000 } }, { length: 1, freedom: { ...turn, acceleration: 1500 } }, { length: 1 }];
  const read = (gravity: number, root: boolean, ...coordinates: readonly number[]): number => withTimed({
    ...TRIAL_SETTING, id: "apart", gravity: { x: 0, y: -gravity, z: 0 }, end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", joints), { place: TRIAL_ORIGIN })],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  }, ({ staging }) => leastApart(staging, [{ body: 0, root, coordinates: Int32Array.from(coordinates) }]));

  // At that distance a pose that is off by what a solve leaves open bends the cubic exactly by the limit.
  for (const [coordinate, limit] of [[0, 6000], [1, 1500]] as const) {
    const apart: number = read(9.81, false, coordinate);
    const piece = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(piece, 0, apart, 0, 0, MET * TRIAL_SETTING.tolerance.angle, 0);
    assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(piece, 0, 0) - limit) <= 1e-9 * limit);
  }
  // The coordinate that may change its rate least decides, and one without a limit asks for nothing.
  assert.equal(read(9.81, false, 0, 1, 2), read(9.81, false, 1));
  assert.equal(read(9.81, false, 2), 0);
  // A root is measured by gravity, and floats without a measure where there is none.
  assert.ok(Math.abs(read(9.81, true) - Math.sqrt((6 * MET * TRIAL_SETTING.tolerance.distance) / 9.81)) <= 1e-12);
  assert.equal(read(0, true), 0);
});
