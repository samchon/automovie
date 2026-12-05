import type { IAutoMovieResolveContactEvents, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieEngineCompositionContact } from "../../composition/AutoMovieEngineCompositionContact";

describe("contact impact scan clearance certificates", () => {
  it("refuses a clearance at or before the touch, unbounded, or past the step instead of suppressing the contact", () => {
    // A point rising from a body it touches at 0 s over a 1 s step.
    for (const time of [0, Infinity, 2, 0.5])
      assert.throws(
        () =>
          AutoMovieEngineCompositionContact.prepareResolveEvents({
            step: 1,
            weapons: [{ id: "point", owner: "point", radius: 0, position: (t: number): IAutoMovieVector3 => ({ x: 0, y: t, z: 0 }) }],
            bodies: [{ id: "surface", distance: (): number => 0, departure: (): IAutoMovieResolveContactEvents.IDeparture => ({ kind: "clearance", time }) }],
          })(0, 1),
        RangeError,
        `clearance ${time}`,
      );
  });
});
