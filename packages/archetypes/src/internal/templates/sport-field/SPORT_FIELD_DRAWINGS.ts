import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type Drawing = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, string>;

const tubing = (axis: AutoMovieArchetypeFinish.Axis): Drawing =>
  AutoMovieArchetypeFinish.edged({
    along: axis,
    unit: "shortest",
    corner: 0.16,
    stations: [
      [0, 0.12],
      [0, 0.05, 0.05],
      [0, 0.05, 0.07],
      [0, 0, 0.1],
      [1, 0, -0.1],
      [1, 0.05, -0.07],
      [1, 0.05, -0.05],
      [1, 0.12],
    ],
  });

const sheet = (axis: AutoMovieArchetypeFinish.Axis): Drawing =>
  AutoMovieArchetypeFinish.edged({
    along: axis,
    unit: axis,
    corner: 1,
    stations: [
      [0, 0.15],
      [0.15, 0],
      [0.85, 0],
      [1, 0.15],
    ],
  });

const cappedPost = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.92, 0],
    [1, 0, 0.08],
    [1, 1, -0.9],
    [0.94, 1, -0.86],
    [0.94, 1, -0.78],
    [1, 1, -0.74],
    [1, 1, -0.3],
    [0.94, 1, -0.12],
    [0.8, 1, -0.03],
    [0.5, 1],
  ],
});

const roundedBox = (edge: number): Drawing =>
  AutoMovieArchetypeFinish.eased({ edge });

const bar = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.8, 0],
    [1, 0, 0.2],
    [1, 1, -0.2],
    [0.8, 1],
  ],
});

const roundGoalPost = AutoMovieArchetypeFinish.turned({
  meridian: [
    [1, 0],
    [1, 0, 1.6],
    [0.95, 0, 1.7],
    [0.95, 1],
  ],
});

const easedRing = AutoMovieArchetypeFinish.ring({
  section: [
    [0.7, 0],
    [1, 0, 0.3],
    [1, 1, -0.3],
    [0.7, 1],
    [0.2, 1],
    [0, 1, -0.2],
    [0, 0, 0.2],
    [0.2, 0],
  ],
});

const annularPlate = AutoMovieArchetypeFinish.ring({
  section: [
    [0.98, 0],
    [1, 0.3],
    [1, 0.7],
    [0.98, 1],
    [0.01, 1],
    [0, 0.8],
    [0, 0.2],
    [0.01, 0],
  ],
});

const stump = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.94, 0],
    [1, 0, 0.12],
    [1, 1],
  ],
});

const bail = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.7, 0],
    [0.9, 0.02],
    [1, 0.08],
    [1, 0.16],
    [0.84, 0.2],
    [0.84, 0.26],
    [1, 0.34],
    [1, 0.66],
    [0.84, 0.74],
    [0.84, 0.8],
    [1, 0.84],
    [1, 0.92],
    [0.9, 0.98],
    [0.7, 1],
  ],
});

const spikeTip = AutoMovieArchetypeFinish.turned({
  meridian: [
    [1, 0],
    [1, 0.3],
    [0.7, 0.34],
    [0.2, 0.96],
    [0, 1],
  ],
});

const hurdleBar = AutoMovieArchetypeFinish.cut({
  unit: "x",
  stations: [
    [0, 0.08],
    [0.0005, 0.03],
    [0.0015, 0],
    [0.9985, 0],
    [0.9995, 0.03],
    [1, 0.08],
  ],
});

const rimmedDisc = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0, 0.1],
    [0.84, 0.1],
    [0.88, 0],
    [0.97, 0],
    [1, 0.1],
    [1, 0.9],
    [0.97, 1],
    [0.88, 1],
    [0.84, 0.9],
    [0, 0.9],
  ],
});

const treadY: Drawing = {
  type: "finish",
  bodies: [
    { form: sheet("y"), size: { x: 1, y: 0.7, z: 1 }, at: { x: 0, y: -0.15, z: 0 } },
    ...Array.from({ length: 7 }, (_, index) => ({
      form: sheet("y"),
      size: { x: 0.86, y: 0.4, z: 0.05 },
      at: { x: 0, y: 0.3, z: (index + 1) / 8 - 0.5 },
    })),
  ],
};

const startingRail: Drawing = {
  type: "finish",
  bodies: [
    { form: tubing("z"), size: { x: 1, y: 0.8, z: 1 }, at: { x: 0, y: -0.1, z: 0 } },
    ...Array.from({ length: 24 }, (_, tooth) => ({
      form: AutoMovieArchetypeFinish.plate({
        axis: "x",
        outline: [[-1, -1], [1, 0.4], [1, 1], [-1, 1]],
        stations: [[0, 1], [1, 1]],
      }),
      size: { x: 0.5, y: 0.2, z: 0.026 },
      at: { x: 0, y: 0.4, z: 0.04 * (tooth - 11.5) },
    })),
  ],
};

const footFace: Drawing = {
  type: "finish",
  bodies: [
    { form: sheet("z"), size: { x: 1, y: 1, z: 0.6 }, at: { x: 0, y: 0, z: -0.2 } },
    ...Array.from({ length: 9 }, (_, rib) => ({
      form: sheet("z"),
      size: { x: 0.9, y: 0.05, z: 0.5 },
      at: { x: 0, y: 0.1 * (rib - 4), z: 0.25 },
    })),
  ],
};

const targetRound = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0, 0.1], [0.93, 0.1], [0.95, 0], [0.985, 0], [1, 0.05],
    [1, 0.3], [0.99, 0.33], [0.99, 0.67], [1, 0.7], [1, 1],
  ],
});

const targetSquare = AutoMovieArchetypeFinish.edged({
  along: "z",
  unit: "z",
  corner: 0.1,
  stations: [
    [0, 0.06], [0.05, 0], [0.32, 0], [0.33, 0.03], [0.34, 0],
    [0.65, 0], [0.66, 0.03], [0.67, 0], [0.95, 0], [1, 0.06],
  ],
});

const matZ = AutoMovieArchetypeFinish.edged({
  along: "z",
  unit: "z",
  corner: 0.4,
  stations: [
    [0, 0.14], [0.05, 0.05], [0.14, 0], [0.46, 0], [0.48, 0.03],
    [0.52, 0.03], [0.54, 0], [0.86, 0], [0.95, 0.05], [1, 0.14],
  ],
});

const gateLeaf = (horse: 1 | -1): Drawing => ({
  type: "finish",
  bodies: [
    { form: matZ, size: { x: 0.9, y: 0.94, z: 0.4 }, at: { x: 0, y: 0, z: 0.2 * horse } },
    ...([1, -1] as const).flatMap((side) => [
      { form: tubing("y"), size: { x: 0.08, y: 1, z: 1 }, at: { x: 0.46 * side, y: 0, z: 0 } },
      { form: tubing("x"), size: { x: 0.84, y: 0.05, z: 1 }, at: { x: 0, y: 0.475 * side, z: 0 } },
    ]),
    ...([-0.2, 0.1] as const).map((up) => ({
      form: tubing("x"), size: { x: 0.84, y: 0.03, z: 0.8 }, at: { x: 0, y: up, z: -0.1 * horse },
    })),
  ],
});

const jumpBoard: Drawing = {
  type: "finish",
  bodies: [
    { form: sheet("y"), size: { x: 1, y: 1, z: 0.92 }, at: { x: 0, y: 0, z: -0.04 } },
    { form: roundedBox(0.15), size: { x: 1, y: 0.96, z: 0.07 }, at: { x: 0, y: -0.02, z: 0.465 } },
  ],
};

/** High-detail surface finishes for sport-field templates. */
export const SPORT_FIELD_DRAWINGS = {
  tubeX: tubing("x"),
  tubeY: tubing("y"),
  tubeZ: tubing("z"),
  sheetX: sheet("x"),
  sheetY: sheet("y"),
  sheetZ: sheet("z"),
  matX: AutoMovieArchetypeFinish.edged({
    along: "x",
    unit: "x",
    corner: 0.4,
    stations: [
      [0, 0.14],
      [0.05, 0.05],
      [0.14, 0],
      [0.46, 0],
      [0.48, 0.03],
      [0.52, 0.03],
      [0.54, 0],
      [0.86, 0],
      [0.95, 0.05],
      [1, 0.14],
    ],
  }),
  cappedPost,
  roundedFloat: roundedBox(0.3),
  bar,
  roundGoalPost,
  easedRing,
  annularPlate,
  stump,
  bail,
  spikeTip,
  hurdleBar,
  rimmedDisc,
  treadY,
  startingRail,
  footFace,
  jumpBoard,
  targetRound,
  targetSquare,
  gateLeafFront: gateLeaf(-1),
  gateLeafRear: gateLeaf(1),
} as const;
