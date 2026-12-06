import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";

function minus(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function length(a: IAutoMovieVector3): number {
  return Math.hypot(a.x, a.y, a.z);
}

test("reads the toe joint from the rest skeleton as a fresh point", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const read = prepareHumanFootOffset(body, "left", "mtp");
  const expected: IAutoMovieVector3 = minus(
    body.rest[AutoMovieEngineBoneIndex.leftToes]!,
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
  );
  assert.deepEqual(read(), expected);
  assert.deepEqual(read(30), expected);
  assert.notStrictEqual(read(), read());
});

test("keeps a foot-owned socket fixed and swings a toe-owned one rigidly about the toe joint", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const side of ["left", "right"] as const) {
    const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
    const foot: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    for (const point of ["heel", "sole", "ball", "toe"] as const) {
      const socket = body.surfaces.sockets[`${point}${suffix}`];
      const read = prepareHumanFootOffset(body, side, point);
      if (socket.bone === `${side}Foot`) {
        assert.deepEqual(read(0), socket.point);
        assert.deepEqual(read(25), socket.point);
        continue;
      }
      const joint: IAutoMovieVector3 = minus(body.rest[AutoMovieEngineBoneIndex[socket.bone]]!, foot);
      const flat: IAutoMovieVector3 = read(0);
      assert.ok(length(minus(flat, { x: joint.x + socket.point.x, y: joint.y + socket.point.y, z: joint.z + socket.point.z })) <= 1e-12);
      // Toe flexion turns the socket about its joint without changing its reach.
      for (const toes of [-20, 15, 40])
        assert.ok(Math.abs(length(minus(read(toes), joint)) - length(socket.point)) <= 1e-12, `${side} ${point} ${toes}`);
      assert.ok(length(minus(read(40), flat)) > 1e-4);
    }
  }
});
