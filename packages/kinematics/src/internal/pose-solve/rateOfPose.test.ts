import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";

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
