import type { IAutoMovieAffordance, IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createMotorcycleArchetype } from "./createMotorcycleArchetype";

function box(
  shapes: readonly IAutoMoviePhysicalShape[],
  id: string,
): Extract<IAutoMoviePhysicalShape, { kind: "box" }> {
  const found: IAutoMoviePhysicalShape | undefined = shapes.find(
    (candidate: IAutoMoviePhysicalShape): boolean => candidate.id === id,
  );
  assert.ok(found?.kind === "box", id);
  return found;
}

describe("createMotorcycleArchetype", (): void => {
  test("seats a scooter rider with both feet forward on the floorboard's two sides", (): void => {
    const scooter = createMotorcycleArchetype({ kind: "scooter", model: "pcx125" }, 31);
    const seat: IAutoMovieAffordance = scooter.affordance("seat");
    assert.equal(seat.astride, false);
    assert.deepEqual(seat.footrests, { left: "leftFloorboard", right: "rightFloorboard" });
    const left: IAutoMovieAffordance = scooter.affordance("leftFloorboard");
    const right: IAutoMovieAffordance = scooter.affordance("rightFloorboard");
    assert.ok(left.frame.translation.z > seat.frame.translation.z);
    assert.ok(left.frame.translation.x > 0 && right.frame.translation.x < 0);
    // The body stops behind the floorboard, so the space over the board is open.
    const shapes: IAutoMoviePhysicalShape[] = scooter.shapes();
    const body = box(shapes, "body");
    const board = box(shapes, "floorboard");
    assert.ok(
      body.transform.position.z + body.halfExtents.z <=
        board.transform.position.z - board.halfExtents.z,
    );
  });

  test("seats a motorcycle rider astride with a foot on each peg", (): void => {
    const motorcycle = createMotorcycleArchetype({ kind: "motorcycle" }, 31);
    const seat: IAutoMovieAffordance = motorcycle.affordance("seat");
    assert.equal(seat.astride, true);
    assert.deepEqual(seat.footrests, { left: "leftFootrest", right: "rightFootrest" });
    // Each peg's inner end stays on the frame's body: the body reaches down
    // to the peg's underside.
    const shapes: IAutoMoviePhysicalShape[] = motorcycle.shapes();
    const body = box(shapes, "body");
    for (const side of ["left", "right"]) {
      const peg: IAutoMoviePhysicalShape | undefined = shapes.find(
        (candidate: IAutoMoviePhysicalShape): boolean => candidate.id === `peg-${side}`,
      );
      assert.ok(peg?.kind === "capsule", side);
      assert.ok(
        body.transform.position.y - body.halfExtents.y <=
          peg.transform.position.y - peg.radius + 1e-12,
        side,
      );    }
  });
});
