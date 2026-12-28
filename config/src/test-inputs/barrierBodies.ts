import { identityRotation } from "./identityRotation.ts";
import { origin } from "./origin.ts";

/** Build the two independent bodies without preparing an unused schedule. */
export function barrierBodies() {
  return [
    {
      id: "ball",
      rig: {
        type: "rig" as const, id: "ball",
        links: [{
          id: "ball", solids: [],
          mass: { mass: 0.4, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: { x: 0, y: 0, z: 0 } },
        }],
      },
      start: {
        in: { type: "world" as const }, place: { rotation: identityRotation(), position: { x: 3, y: 1, z: 0 } },
        velocity: { linear: { x: 0, y: 6, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
      },
    },
    {
      id: "barrier", fixed: true, start: { in: { type: "world" as const }, place: origin() },
      rig: {
        type: "rig" as const, id: "barrier",
        links: [
          { id: "post", mass: null, solids: [] },
          {
            id: "bar", solids: [],
            mass: { mass: 8, centre: { x: 1.5, y: 0, z: 0 }, moments: { x: 0.01, y: 6, z: 6 }, products: { x: 0, y: 0, z: 0 } },
          },
        ],
        joints: [{
          id: "hinge", parent: "post", child: "bar", frame: { rotation: identityRotation(), position: { x: 0, y: 1, z: 0 } },
          motion: {
            type: "axes" as const,
            axes: [{ id: "lift", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 90 }, rest: 0 }],
          },
        }],
      },
    },
  ] as const;
}
