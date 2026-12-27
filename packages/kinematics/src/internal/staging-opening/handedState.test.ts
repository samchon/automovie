import type {
  IAutoMovieResolvedBody,
  IAutoMovieRigLoose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import { handedState } from "./handedState";

/** A cord of one point. */
const LINE: IAutoMovieRigLoose = {
  type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
  rest: Float64Array.of(0, -0.5, 0), fixed: [],
};

describe("The state in which an earlier motion leaves a loose part", (): void => {
  test("a simulation goes on from the rest shape that was reached, not from that of the rig, and only at the begin", (): void => {
    withTimed(createDrive([]), ({ staging, schedule }) => {
      const loose = { loose: [Float32Array.of(3, 0.5, 0)], looseSpeeds: [Float32Array.of(0, 0, 2)], cells: [null], rest: [Float64Array.of(0, -0.6, 0)], memory: [{ format: "automovie.loose.v1", data: Float64Array.of(0, 7) }] };
      const box: number = staging.bodies.findIndex(({ id }) => id === "box");
      const begun = (own: Partial<IAutoMovieResolvedBody.IStart>): Pick<ITimed, "staging" | "schedule"> => ({
        schedule,
        staging: {
          ...staging,
          bodies: staging.bodies.map((body, number) =>
            number !== box ? body : { ...body, start: { ...body.start!, ...own }, rig: { ...body.rig, rig: { ...body.rig.rig, loose: [LINE] } } }),
        },
      });
      const part = { body: box, link: null, loose: 0 };
      const begin: number = schedule.seconds[0]!;
      const handed = handedState(begun({ loose }), part, begin);
      assert.ok(handed?.success);
      assert.deepEqual([handed.value.rest, [...handed.value.places], [...handed.value.speeds]], [loose.rest[0], [3, 0.5, 0], [0, 0, 2]]);
      // A memory that tells no mesh is dropped with an error, and the rest goes on alike.
      const damaged = handedState(begun({ loose: { ...loose, memory: [{ format: "automovie.loose.v1", data: Float64Array.of(7) }] } }), part, begin);
      assert.ok(damaged !== null && !damaged.success);
      assert.deepEqual([damaged.errors.map(({ kind }) => kind), damaged.value], [["conflict"], handed.value]);
      assert.equal(handedState(begun({ loose }), part, begin + 1), null);
      assert.equal(handedState(begun({}), part, begin), null);
    });
  });
});
