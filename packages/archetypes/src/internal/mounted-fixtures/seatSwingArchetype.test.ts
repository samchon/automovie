import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { seatSwingArchetype } from "./seatSwingArchetype";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, message: string): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${message}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

const DIMENSIONS = { pivot: 2.4, clearance: 0.4, seatWidth: 0.45, seatDepth: 0.17, grip: 0.6 };

test("hangs the seat its pivot height less its ground clearance below the pivot", (): void => {
  const seat = seatSwingArchetype({ dimensions: DIMENSIONS });
  assert.ok(Math.abs((seat.dimensions.length ?? NaN) - 2) <= 1e-12);
  // The seat contact sits at the middle of its front edge, +Z the way the sitter faces.
  const frame = seat.affordance("seat").frame;
  near(frame.translation, { x: 0, y: -2, z: 0.085 }, "seat");
  near(AutoMovieArchetypeFrame.axis(frame, "z"), { x: 0, y: 0, z: 1 }, "seat facing");
  assert.equal(seat.affordance("seat").width, 0.45);
  assert.equal(seat.affordance("seat").depth, 0.17);
});

test("grips each chain the swing's grip height above the seat, at the seat's sides", (): void => {
  const seat = seatSwingArchetype({ dimensions: DIMENSIONS });
  near(seat.affordance("leftChain").frame.translation, { x: 0.225, y: -1.4, z: 0 }, "left");
  near(seat.affordance("rightChain").frame.translation, { x: -0.225, y: -1.4, z: 0 }, "right");
});
