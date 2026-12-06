import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import type { IStop } from "./IStop";
import { prepareRefine } from "./prepareRefine";

describe("prepareRefine", () => {
  test("adds only the middle on a straight run", () => {
    const stopAt = (distance: number): IStop => ({ distance, point: { x: distance, y: 0, z: 0 } });
    const stops: IStop[] = prepareRefine(stopAt)(stopAt(0), stopAt(8));
    assert.deepEqual(stops.map((stop) => stop.distance), [4, 8]);
  });

  test("halves a circular arc until every chord lies within the refinement of the arc", () => {
    const radius: number = 2;
    const stopAt = (distance: number): IStop => ({
      distance,
      point: { x: radius * Math.sin(distance / radius), y: 0, z: radius * (1 - Math.cos(distance / radius)) },
    });
    const stops: IStop[] = [stopAt(0), ...prepareRefine(stopAt)(stopAt(0), stopAt(Math.PI))];
    assert.equal(stops.at(-1)!.distance, Math.PI);
    for (let i = 1; i < stops.length; ++i) {
      const span: number = stops[i]!.distance - stops[i - 1]!.distance;
      assert.ok(span > 0);
      // The sagitta r (1 - cos(θ / 2)) of each chord.
      assert.ok(radius * (1 - Math.cos(span / (2 * radius))) <= FILM_REFINEMENT);
    }
  });
});
