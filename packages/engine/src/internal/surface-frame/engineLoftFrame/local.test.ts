import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { local } from "./local";

test("reads a point's offset along each chart axis", () => {
  assert.deepEqual(local({ origin: [1, 2, 3], u: [1, 0, 0], v: [0, 0, 1] }, [3, 9, 8]), [2, 5]);
});

test("inverts placement on an orthonormal frame", () => {
  const s: number = Math.SQRT1_2;
  const frame = { origin: [10, -2, 4] as [number, number, number], u: [s, s, 0] as [number, number, number], v: [0, 0, 1] as [number, number, number] };
  const x: number = 3;
  const z: number = -7;
  const p: [number, number, number] = [
    frame.origin[0] + x * frame.u[0] + z * frame.v[0],
    frame.origin[1] + x * frame.u[1] + z * frame.v[1],
    frame.origin[2] + x * frame.u[2] + z * frame.v[2],
  ];
  const [lx, lz] = local(frame, p);
  assert.ok(Math.abs(lx - x) < 1e-14);
  assert.ok(Math.abs(lz - z) < 1e-14);
});
