import type { IAutoMovieRigidTransform, IAutoMovieStaging } from "@automovie/interface";

const location = { file: "barrier.ts", line: 1, column: 1 };
const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/**
 * Two bodies that share nothing. A ball leaves a height of 1 m with 6 m/s upward. A
 * barrier turns about one hinge from 0 degrees at 0 s to `angle` at 2 s, and stays
 * there until `end`.
 */
export function createBarrierStaging({ angle = 80, end = 10 }: { readonly angle?: number; readonly end?: number } = {}): IAutoMovieStaging {
  const moments: readonly (readonly [string, number, number])[] = [["closed", 0, 0], ["open", 2, angle], ["late", end, angle]];
  return {
    type: "staging", id: "barrier", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "late" },
    bodies: [
      {
        id: "ball", location,
        rig: {
          type: "rig", id: "ball", location,
          links: [{
            id: "ball", solids: [],
            mass: { mass: 0.4, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: { x: 0, y: 0, z: 0 } },
          }],
        },
        start: {
          in: { type: "world" }, place: { ...origin, position: { x: 3, y: 1, z: 0 } },
          velocity: { linear: { x: 0, y: 6, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        },
      },
      {
        id: "barrier", location, fixed: true, start: { in: { type: "world" }, place: origin },
        rig: {
          type: "rig", id: "barrier", location,
          links: [
            { id: "post", mass: null, solids: [] },
            {
              id: "bar", solids: [],
              mass: { mass: 8, centre: { x: 1.5, y: 0, z: 0 }, moments: { x: 0.01, y: 6, z: 6 }, products: { x: 0, y: 0, z: 0 } },
            },
          ],
          joints: [{
            id: "hinge", parent: "post", child: "bar", frame: { ...origin, position: { x: 0, y: 1, z: 0 } },
            motion: {
              type: "axes",
              axes: [{ id: "lift", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 90 }, rest: 0 }],
            },
          }],
        },
      },
    ],
    statements: moments.flatMap(([id, second, value]): IAutoMovieStaging["statements"] => [
      { type: "instant", id, location, at: { type: "second", second } },
      {
        type: "goal", id: `${id}-angle`, location, when: { type: "moment", at: { type: "instant", id } },
        aim: {
          type: "measure", measure: { type: "coordinate", coordinate: { body: "barrier", of: "hinge", axis: "lift" } },
          within: { least: value, most: value },
        },
      },
    ]),
  };
}
