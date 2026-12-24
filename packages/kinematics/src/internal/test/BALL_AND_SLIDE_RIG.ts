import type { IAutoMovieRig } from "@automovie/interface";

/** A lamp on a rail: a slide and a turn in one joint, a ball in the next, and links of unlike masses. */
export const BALL_AND_SLIDE_RIG: IAutoMovieRig = {
  type: "rig",
  id: "lamp",
  location: { file: "rigs.ts", line: 5, column: 1 },
  links: [
    {
      id: "rail", solids: [],
      mass: { mass: 12, centre: { x: 0.1, y: 0, z: 0 }, moments: { x: 0.4, y: 1.1, z: 0.9 }, products: { x: 0.02, y: 0, z: -0.05 } },
    },
    {
      id: "arm", solids: [],
      mass: { mass: 3, centre: { x: 0, y: 0.2, z: 0.05 }, moments: { x: 0.05, y: 0.01, z: 0.06 }, products: { x: 0, y: 0.004, z: 0 } },
    },
    {
      id: "shade", solids: [],
      mass: { mass: 1.5, centre: { x: 0.03, y: 0.1, z: 0 }, moments: { x: 0.02, y: 0.02, z: 0.01 }, products: { x: 0, y: 0, z: 0.003 } },
    },
  ],
  joints: [
    {
      id: "carriage", parent: "rail", child: "arm",
      frame: { position: { x: 0.3, y: 0.05, z: 0 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } },
      motion: {
        type: "axes",
        axes: [
          { id: "swivel", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -170, most: 170 }, rest: 0 },
          { id: "travel", motion: "slide", direction: { x: 0.6, y: 0, z: 0.8 }, range: { least: -1, most: 1 }, rest: 0 },
        ],
      },
    },
    {
      id: "neck", parent: "arm", child: "shade",
      frame: { position: { x: 0, y: 0.4, z: 0 }, rotation: { x: 0.28, y: 0, z: 0, w: 0.96 } },
      motion: {
        type: "ball", axis: { x: 0, y: 0.6, z: 0.8 }, side: { x: 1, y: 0, z: 0 },
        x: { range: { least: -179, most: 179 }, rest: 0 }, y: { range: { least: -179, most: 179 }, rest: 0 }, twist: { range: { least: -90, most: 90 }, rest: 0 },
      },
    },
  ],
};
