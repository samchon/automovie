import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionRotorcraft } from "../../motion/AutoMovieEngineMotionRotorcraft";
import { allocateRotorcraftMoments } from "./allocateRotorcraftMoments";

const rotor = (
  x: number,
  z: number,
  spin: AutoMovieEngineMotionRotorcraft.IRotor["spin"],
): AutoMovieEngineMotionRotorcraft.IRotor => ({ position: { x, y: 0, z }, spin, thrust: 2, moment: 0.5, speed: 100 });

describe("allocateRotorcraftMoments", (): void => {
  const rotors = [
    rotor(1, 1, "clockwise"),
    rotor(-1, 1, "counterclockwise"),
    rotor(-1, -1, "clockwise"),
    rotor(1, -1, "counterclockwise"),
  ];
  const rows = allocateRotorcraftMoments(rotors);

  test("inverts the X-quad mixer for any body moment, at unchanged collective thrust", (): void => {
    // Rotor i at p with throttle change u adds p x (0, T u, 0) = (-p.z T u, 0, p.x T u); seen from
    // above, a clockwise rotor spins about -Y, so its drag adds +M u about Y and a counterclockwise one -M u.
    for (const moment of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0.3, y: -0.7, z: 1.9 },
    ]) {
      const total: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let collective: number = 0;
      rotors.forEach((r: AutoMovieEngineMotionRotorcraft.IRotor, i: number): void => {
        const row: IAutoMovieVector3 = rows[i]!.row;
        const u: number = row.x * moment.x + row.y * moment.y + row.z * moment.z;
        total.x += -r.position.z * r.thrust * u;
        total.y += (r.spin === "clockwise" ? 1 : -1) * r.moment * u;
        total.z += r.position.x * r.thrust * u;
        collective += u;
      });
      assert.ok(Math.abs(total.x - moment.x) < 1e-15, `x ${total.x}`);
      assert.ok(Math.abs(total.y - moment.y) < 1e-15, `y ${total.y}`);
      assert.ok(Math.abs(total.z - moment.z) < 1e-15, `z ${total.z}`);
      assert.ok(Math.abs(collective) < 1e-15);
    }
  });

  test("scales each row by its length", (): void => {
    for (const { row, scale } of rows) assert.equal(scale, Math.hypot(row.x, row.y, row.z));
  });
});
