import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/AutoMovieArchetypeWheelchair";
import { createWheelchairArchetype } from "./createWheelchairArchetype";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

describe("createWheelchairArchetype", (): void => {
  // The Ergo 3 sheet row at a 410 mm seat: 435 deep, 485 high at the edge, 595 mm wide overall, arms 220 mm up.
  const chair = createWheelchairArchetype({ model: "ergo3-410-7" }, 1);

  test("builds the read model's figures whole", (): void => {
    near(chair.dimensions.seatWidth, 0.41);
    near(chair.dimensions.width, 0.595);
    near(chair.dimensions.mass, 14);
  });

  test("seats the sitter on the seat's front edge, feet on the footplates", (): void => {
    const seat: IAutoMovieAffordance = chair.affordance("seat");
    near(seat.frame.translation.x, 0);
    near(seat.frame.translation.y, 0.485);
    near(seat.frame.translation.z, 0.435);
    near(seat.width, 0.41);
    assert.deepEqual(seat.footrests, { left: "leftFootplate", right: "rightFootplate" });
  });

  test("rests the arms the arm height over the seat edge, at the seat's sides", (): void => {
    for (const [id, sign] of [["leftArm", 1], ["rightArm", -1]] satisfies [AutoMovieArchetypeWheelchair.Affordance, number][]) {
      const arm: IAutoMovieAffordance = chair.affordance(id);
      near(arm.frame.translation.x, sign * 0.205);
      near(arm.frame.translation.y, 0.485 + 0.22 + 0.015);
      near(arm.frame.translation.z, 0.435 / 2);
    }
  });

  test("hangs the rear wheels at the overall width, a handrim only on a self-propelled chair", (): void => {
    near(chair.affordance("leftSpin").frame.translation.x, 0.595 / 2 - 0.015);
    near(chair.affordance("leftSpin").frame.translation.y, 12 * 0.0254);
    assert.ok(chair.affordances.some((site: IAutoMovieAffordance): boolean => site.id === "leftRim"));
    const transport = createWheelchairArchetype({ kind: "transport" }, 1);
    assert.ok(transport.affordances.every((site: IAutoMovieAffordance): boolean => !site.id.endsWith("Rim")));
  });
});
