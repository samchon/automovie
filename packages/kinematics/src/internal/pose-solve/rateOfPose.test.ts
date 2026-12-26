import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { LASTING } from "../test/LASTING";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";

test("bounds of rates change nothing while the rates keep them, and else another joint takes over the rest", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const [first, second]: readonly number[] = [20, 30];
  const at = (turn: number): readonly [number, number] => [
    AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180),
  ];
  const [[y, z], [far, high]] = [at(first!), at(first! + second!)];
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { fixed: true, rig: drawChain("arm", [{ length: 1, freedom: { rest: first! } }, { length: 1, freedom: { rest: second! } }]) },
      { fixed: true, rig: GROUND_RIG, place: { position: { x: 0, y: y + far, z: z + high }, rotation: { ...zero, w: 1 } } },
    ],
    statements: [wishFrame({
      id: "follow",
      of: { type: "body", body: "arm", frame: "tip" },
      around: { type: "body", body: "ground", frame: "top" },
      hold: { z: 0 },
      when: LASTING,
    })],
  });
  const near: IAutoMovieResolvedPose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one, velocity: { linear: one.body === 1 ? { ...zero, z: 1 } : zero, angular: zero }, rates: new Float64Array(one.values.length),
    })),
  };
  const ratesWithin = (most: number | null): Float64Array => acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, {
    near, rounds: 0,
    rates: most === null ? null : { least: Float64Array.of(-Infinity, -Infinity), most: Float64Array.of(most, Infinity) },
  }))).pose.bodies[0]!.rates!;
  const free: Float64Array = ratesWithin(null);
  // The joint farther from the tip has the longer lever, so it takes the greater part.
  assert.ok(free[0]! > free[1]! && free[1]! > 0, free.join(" "));
  assert.deepEqual(ratesWithin(free[0]!), free);
  const [slow, quick] = ratesWithin(free[0]! / 2);
  assert.ok(Math.abs(slow! - free[0]! / 2) <= 1e-6, `${slow} for ${free[0]! / 2}`);
  // The tip still rises with one metre per second.
  const rise: number = (slow! * (y + far) + quick! * far) * Math.PI / 180;
  assert.ok(Math.abs(rise - 1) <= 1e-6, `${rise} m/s`);
});

test("a radial component cannot change the rate of a single turning link", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [length, turn, speed] of [[1, 0.002, 2], [0.2, -40, -0.4], [7, 110, 0.7]] as const) {
    const angle: number = turn * Math.PI / 180;
    const y: number = AutoMovieGeometryMath.cos(angle);
    const z: number = AutoMovieGeometryMath.sin(angle);
    const stated: stateBodies.IStated = stateBodies({
      bodies: [
        { fixed: true, rig: drawChain("link", [{ length, freedom: { rest: turn } }]) },
        {
          fixed: true, rig: GROUND_RIG,
          place: { position: { x: 0, y: y * length, z: z * length }, rotation: { ...zero, w: 1 } },
        },
      ],
      statements: [wishFrame({
        id: "follow",
        of: { type: "body", body: "link", frame: "tip" },
        around: { type: "body", body: "ground", frame: "top" },
        hold: { y: 0, z: 0 },
        when: LASTING,
      })],
    });
    for (const radial of [0, 0.01, -0.05]) {
      const linear: IAutoMovieVector3 = { x: 0, y: radial * y - speed * z, z: radial * z + speed * y };
      const near: IAutoMovieResolvedPose = {
        bodies: stated.pose.bodies.map((one) => ({
          ...one,
          velocity: { linear: one.body === 1 ? linear : zero, angular: zero },
          rates: new Float64Array(one.values.length),
        })),
      };
      const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near })));
      const rate: number = solved.pose.bodies[0]!.rates![0]!;
      // The link can follow only the tangential component of the target's velocity.
      assert.ok(Math.abs(length * rate * Math.PI / 180 - speed) <= 1e-9, `${turn} degrees, radial ${radial}: ${rate}`);
    }
  }
});
