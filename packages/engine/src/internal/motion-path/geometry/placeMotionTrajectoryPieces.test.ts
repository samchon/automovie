import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { placeMotionTrajectoryPieces } from "./placeMotionTrajectoryPieces";

const CURSOR = { x: 2, y: 0, z: 3, heading: 90, length: 0, progress: 0 };

describe("placeMotionTrajectoryPieces", () => {
  test("cuts a row into pieces of at most half a radian of turn", () => {
    // Curvature reaches 0.1 + 0.05 * 10 = 0.6 /m over 10 m: ceil(6 / 0.5) = 12 pieces.
    const pieces = placeMotionTrajectoryPieces({ start: 0.1, rate: 0.05, inserted: false }, CURSOR, 10, false);
    assert.equal(pieces.length, 12);
    assert.deepEqual({ ground: pieces[0]!.ground, x: pieces[0]!.x, z: pieces[0]!.z }, { ground: 0, x: 2, z: 3 });
    assert.ok(nclose(pieces[0]!.angle, Math.PI / 2, 1e-15));
    pieces.forEach((piece, k) => assert.ok(nclose(piece.ground, (10 * k) / 12, 1e-15), `${k}`));
  });

  test("keeps one piece for a straight row and turns a reversed one about", () => {
    const straight = placeMotionTrajectoryPieces({ start: 0, rate: 0, inserted: false }, CURSOR, 10, false);
    assert.equal(straight.length, 1);
    const reversed = placeMotionTrajectoryPieces({ start: 0, rate: 0, inserted: false }, CURSOR, 10, true);
    assert.ok(nclose(reversed[0]!.angle, (270 * Math.PI) / 180, 1e-15));
  });

  test("places each circle piece on the circle", () => {
    const kappa = 0.25;
    const pieces = placeMotionTrajectoryPieces({ start: kappa, rate: 0, inserted: false }, CURSOR, 8, false);
    assert.equal(pieces.length, 4);
    // Heading +X turning toward -Z: the centre lies 4 m to the left of the start.
    const centre = { x: 2, z: 3 - 1 / kappa };
    for (const piece of pieces)
      assert.ok(nclose(Math.hypot(piece.x - centre.x, piece.z - centre.z), 1 / kappa, 1e-13), JSON.stringify(piece));
  });
});
