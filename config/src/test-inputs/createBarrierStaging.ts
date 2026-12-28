import { atMoment } from "./atMoment.ts";
import { barrierBodies } from "./barrierBodies.ts";
import { momentAt } from "./momentAt.ts";

/**
 * Two bodies that share nothing. A ball leaves a height of 1 m with 6 m/s upward. A
 * barrier turns about one hinge from 0 degrees at 0 s to `angle` at 2 s, and stays
 * there until `end`.
 */
export function createBarrierStaging({ angle = 80, end = 10 }: { readonly angle?: number; readonly end?: number } = {}) {
  const moments: readonly (readonly [string, number, number])[] = [["closed", 0, 0], ["open", 2, angle], ["late", end, angle]];
  return {
    type: "staging" as const, id: "barrier", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant" as const, id: "late" },
    bodies: barrierBodies(),
    statements: moments.flatMap(([id, second, value]) => [
      momentAt(id, second),
      {
        type: "goal" as const, id: `${id}-angle`, required: true, when: { type: "moment" as const, at: atMoment(id) },
        aim: {
          type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: "barrier", of: "hinge", axis: "lift" } },
          within: { least: value, most: value },
        },
      },
    ]),
  };
}
