import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../../../test/src/support/unit";
import { prepareVehicleFrontVelocity } from "./prepareVehicleFrontVelocity";

function reader(
  position: (t: number) => IAutoMovieVector3,
  reads: number[],
): IAutoMovieMotionHumanPropReader {
  const frame = (t: number): IAutoMovieRigidTransform => {
    reads.push(t);
    return { position: position(t), rotation: { x: 0, y: 0, z: 0, w: 1 } };
  };
  return {
    prop: { subject: "car", frame: frame(0), points: {} },
    frame,
  };
}

test("reads a constant velocity exactly from a straight track", () => {
  const reads: number[] = [];
  const velocity = prepareVehicleFrontVelocity(
    reader((t: number) => ({ x: 2 + 12 * t, y: 0, z: -5 * t }), reads),
  );
  for (const t of [0, 0.5, 3]) {
    const v: IAutoMovieVector3 = velocity(t);
    assert.ok(Math.abs(v.x - 12) < 1e-9 && v.y === 0 && Math.abs(v.z + 5) < 1e-9, `${t}`);
  }
});

test("is exact for a uniformly accelerating track, as a central difference", () => {
  const velocity = prepareVehicleFrontVelocity(
    reader((t: number) => ({ x: 1.5 * t * t, y: 0, z: 0 }), []),
  );
  for (const t of [0.25, 1, 2.5])
    assert.ok(Math.abs(velocity(t).x - 3 * t) < 1e-9, `${t}`);
});

test("reads two frames per sample, symmetric about the sampled second", () => {
  const reads: number[] = [];
  const velocity = prepareVehicleFrontVelocity(
    reader((t: number) => ({ x: t, y: 0, z: 0 }), reads),
  );
  reads.length = 0;
  velocity(2);
  assert.equal(reads.length, 2);
  assert.ok(Math.abs(reads[0]! + reads[1]! - 4) < 1e-12);
  assert.ok(reads[0]! > 2 && reads[1]! < 2);
});
