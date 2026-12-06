import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeDragged } from "../../vehicles/AutoMovieArchetypeDragged";
import { createDraggedArchetype } from "./createDraggedArchetype";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("createDraggedArchetype", (): void => {
  test("hooks a plough's traces at the beam's clevis, the length's half ahead, at its height", (): void => {
    const plough = createDraggedArchetype({ kind: "plough", length: 2, height: 0.5, handleSpread: 0.6, handleHeight: 0.9 });
    const coupling: IAutoMovieAffordance = plough.affordance("coupling");
    near(coupling.frame.translation.y, 0.5);
    near(coupling.frame.translation.z, 1);
    for (const [id, sign] of [["leftHandle", 1], ["rightHandle", -1]] satisfies [AutoMovieArchetypeDragged.Affordance, number][]) {
      const handle: IAutoMovieAffordance = plough.affordance(id);
      near(handle.frame.translation.x, sign * 0.3);
      near(handle.frame.translation.y, 0.9);
      near(handle.frame.translation.z, -1);
    }
  });

  test("hooks a log at its axis, half its diameter up", (): void => {
    const log = createDraggedArchetype({ kind: "log", length: 4, width: 0.4 });
    near(log.affordance("coupling").frame.translation.y, 0.2);
    near(log.affordance("coupling").frame.translation.z, 2);
  });

  test("beds a sledge's load at its height over 90 percent of its length", (): void => {
    const bed: IAutoMovieAffordance = createDraggedArchetype({ kind: "sledge", length: 2, width: 0.8, height: 0.3 }).affordance("bed");
    near(bed.frame.translation.y, 0.3);
    near(bed.width, 0.8);
    near(bed.depth, 1.8);
  });

  test("records the given sizes and refuses one that is not positive", (): void => {
    near(createDraggedArchetype({ kind: "harrow", length: 1.5 }).dimensions.length, 1.5);
    assert.throws(
      (): unknown => createDraggedArchetype({ kind: "harrow", width: 0 }),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === "width",
    );
  });
});
