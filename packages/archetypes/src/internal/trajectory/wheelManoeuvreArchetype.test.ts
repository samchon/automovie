import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeManoeuvre } from "../../core/AutoMovieArchetypeManoeuvre";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { wheelManoeuvreArchetype } from "./wheelManoeuvreArchetype";

const ROUNDING: number = 32 * Number.EPSILON;
const RANGE: AutoMovieArchetypeManoeuvre.ISpeedRange = { minimum: 1, maximum: 6 };
const WHEEL: AutoMovieArchetypeManoeuvre.IWheel = {
  centre: { x: 0, y: 0, z: 0 },
  inner: 2,
  spacing: 2,
  files: 2,
  bearing: 0,
  sweep: 90,
  start: 0,
  end: 2,
};

test("keeps each file at its own radius on the common ray", (): void => {
  const files: AutoMovieArchetypeTrajectory.ISample[][] = wheelManoeuvreArchetype("wheel", WHEEL, RANGE, 1);
  assert.equal(files.length, 2);
  at(files[0]?.[1], 1, { x: Math.SQRT2, y: 0, z: Math.SQRT2 });
  at(files[1]?.[1], 1, { x: 2 * Math.SQRT2, y: 0, z: 2 * Math.SQRT2 });
});

test("lowers the inner file's greatest radius by the outer file's spacing", (): void => {
  // A quarter turn in 1 s admits radii 2/pi to 12/pi m; the outer file sits 2 m out.
  assert.throws(
    () => wheelManoeuvreArchetype("wheel", { ...WHEEL, end: 1 }, RANGE, 0.5),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieArchetypeRefusal && error.feasible?.kind === "range");
      assert.equal(error.axis, "inner");
      const { minimum, maximum } = error.feasible;
      assert.ok(minimum !== null && maximum !== null);
      assert.ok(Math.abs(minimum - 2 / Math.PI) <= ROUNDING);
      assert.ok(Math.abs(maximum - (12 / Math.PI - 2)) <= ROUNDING);
      return true;
    },
  );
});

function at(sample: AutoMovieArchetypeTrajectory.ISample | undefined, time: number, point: IAutoMovieVector3): void {
  assert.ok(sample, `no sample at ${time} s`);
  assert.equal(sample.time, time);
  assert.ok(
    Math.hypot(sample.x - point.x, (sample.y ?? 0) - point.y, sample.z - point.z) <= ROUNDING,
    `Expected ${JSON.stringify(point)} at ${time} s, got ${JSON.stringify(sample)}`,
  );
}
