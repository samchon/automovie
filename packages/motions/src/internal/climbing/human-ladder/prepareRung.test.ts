import type { IAutoMovieMotionHumanLadder } from "@automovie/interface";

import { prepareRung } from "./prepareRung";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const LADDER: IAutoMovieMotionHumanLadder.ILadder = {
  frame: { origin: { x: 1, y: 0, z: 2 }, yaw: 0 },
  ahead: 0.3,
  spacing: 0.28,
  count: 8,
  radius: 0.02,
  width: 0.45,
};
const RUNG: IAutoMovieMotionHumanLadder.IRung = {
  id: "rung1",
  center: { x: 0, y: 0.3, z: 1 },
  axis: { x: 1, y: 0, z: 0 },
  normal: { x: 0, y: 0, z: -1 },
  crown: { x: 0, y: 0.02, z: 0 },
  radius: 0.02,
  width: 0.4,
};

function close(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): void {
  for (const k of ["x", "y", "z"] as const) assert.ok(Math.abs(a[k] - b[k]) < 1e-12, `${k}: ${a[k]} vs ${b[k]}`);
}

test("spaces drawn rungs evenly up the ladder's frame, 0 the floor", () => {
  const rung = prepareRung(LADDER);
  close(rung(0, 0), { x: 1, y: 0, z: 2.3 });
  close(rung(3, 0.1), { x: 1.1, y: 0.84, z: 2.3 });
  close(rung(3, 0.1, "crown"), { x: 1.1, y: 0.86, z: 2.3 });
});

test("reads a resolved rung along its own axis, clamped to its width", () => {
  const rung = prepareRung({ ...LADDER, rungs: [RUNG] });
  close(rung(1, 0.1), { x: 0.1, y: 0.3, z: 1 });
  close(rung(1, 0.5), { x: 0.2, y: 0.3, z: 1 });
  close(rung(1, -0.5, "crown"), { x: -0.2, y: 0.32, z: 1 });
});

test("falls back to the even spacing above the resolved rungs", () => {
  close(prepareRung({ ...LADDER, rungs: [RUNG] })(2, 0), { x: 1, y: 0.56, z: 2.3 });
});

test("keeps the ladder it was prepared from", () => {
  const ladder: IAutoMovieMotionHumanLadder.ILadder = { ...LADDER, frame: { origin: { x: 1, y: 0, z: 2 }, yaw: 0 } };
  const rung = prepareRung(ladder);
  ladder.frame.origin.x = 9;
  close(rung(0, 0), { x: 1, y: 0, z: 2.3 });
});
