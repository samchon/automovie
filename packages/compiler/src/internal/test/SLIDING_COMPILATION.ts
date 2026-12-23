import type { IAutoMovieStagingCompilation } from "@automovie/interface";

const interval = { start: 0, end: 2 };

/** One body of one link that slides a metre in two seconds. */
export const SLIDING_COMPILATION: IAutoMovieStagingCompilation = {
  motion: {
    type: "staged-motion", staging: "slide", digest: "motion", interval,
    curves: [
      { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(-0, 0.5, 0, 0, 0, 0, 0, 0, 1 / 3, 0, 0, 0) },
      { kind: "attitude", width: 4, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    ],
    bodies: [{
      id: "block", exists: [interval], coordinates: new Int32Array(), corrections: new Int32Array(), loose: [],
      placements: [{ type: "free", interval, place: 0, attitude: 1, placeCorrection: -1, attitudeCorrection: -1 }],
      rig: {
        rig: { type: "rig", id: "block", location: { file: "block.ts", line: 1, column: 1 }, links: [{ id: "block", mass: null, solids: [] }] },
        digest: "rig", links: [{ id: "block", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      },
    }],
    orders: [{ interval, bodies: Int32Array.of(0) }], relations: [], events: [], instants: [],
  },
  report: { type: "staging-report", staging: "slide", motion: "motion", statements: [], corrections: [], limits: [], pairs: [], rounds: [] },
};
