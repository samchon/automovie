import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStaggerKneePole } from "./prepareStaggerKneePole";

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < 1e-12;
}

test("sits one metre along the foot's heading from the knee's rest offset", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  for (const side of ["left", "right"] as const) {
    const rest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[side === "left" ? "leftLowerLeg" : "rightLowerLeg"]]!;
    const pole = prepareStaggerKneePole(body, side);
    const root: IAutoMovieVector3 = { x: 1, y: 0.1, z: -2 };
    assert.ok(close(pole(root, 0, 0), { x: 1 + rest.x, y: 0.1 + rest.y, z: -2 + rest.z + 1 }), side);
    // A quarter yaw carries the offset's +X to -Z, and a heading of 90 points +X.
    assert.ok(close(pole(root, 90, 90), { x: 1 + rest.z + 1, y: 0.1 + rest.y, z: -2 - rest.x }), side);
  }
});

test("keeps the knee's horizontal distance from the root under any pelvis yaw", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("f-average");
  const pole = prepareStaggerKneePole(body, "left");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const knee = (yaw: number, heading: number): IAutoMovieVector3 => {
    const p: IAutoMovieVector3 = pole(origin, yaw, heading);
    const h: number = (heading * Math.PI) / 180;
    return { x: p.x - Math.sin(h), y: p.y, z: p.z - Math.cos(h) };
  };
  const reach: number = Math.hypot(knee(0, 0).x, knee(0, 0).z);
  for (const yaw of [-170, -45, 30, 135])
    assert.ok(Math.abs(Math.hypot(knee(yaw, yaw + 10).x, knee(yaw, yaw + 10).z) - reach) < 1e-12, );
});
