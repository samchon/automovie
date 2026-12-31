import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";

type Axis = IAutoMovieModelDrawingFinish.Axis;
type Length = IAutoMovieModelDeclaration.IBind<number, never>;
type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Finish = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, never>;
type Meridian = readonly (readonly [radius: Length, height: Length, rise?: number])[];
type FinishMeasure = Length | readonly [own: Length, x: Length];
type Piece = {
  readonly dress: Finish;
  readonly size: readonly [x: FinishMeasure, y: FinishMeasure, z: FinishMeasure];
  readonly at?: readonly [x: FinishMeasure, y: FinishMeasure, z: FinishMeasure];
  readonly turn?: Readonly<Partial<Record<Axis, number>>>;
};

const RADIUS_AXIS = { x: "z", y: "x", z: "y" } as const;
const WHOLE = [1, 1, 1] as const;

const add = (a: Length, b: Length): Length => ({ operator: "+", left: a, right: b });
const sub = (a: Length, b: Length): Length => ({ operator: "-", left: a, right: b });
const mul = (a: Length, b: Length): Length => ({ operator: "*", left: a, right: b });
const div = (a: Length, b: Length): Length => ({ operator: "/", left: a, right: b });

function turnedForm(
  meridian: readonly (readonly [radius: Length, height: Length, rise?: Length])[],
  axis: Axis = "y",
): Finish {
  return {
    type: "finish",
    unit: RADIUS_AXIS[axis],
    bodies: [{
      form: {
        type: "turned",
        axis,
        meridian: meridian.map(([radius, height, rise = 0]) =>
          [radius, rise === 0 ? height : [height, rise]] as const),
      },
    }],
  };
}

function ringForm(
  section: readonly (readonly [share: Length, height: Length, rise?: number])[],
  bore?: Length | "square",
): Finish {
  const wall = bore === undefined || bore === "square" ? 2 : sub(1, bore);
  const points = section.map(([share, height, rise = 0]) => [
    bore === undefined
      ? share
      : bore === "square"
        ? ([1, sub(mul(2, share), 2)] as const)
        : add(bore, mul(share, wall)),
    rise === 0 ? height : ([height, mul(rise, wall)] as const),
  ] as const);
  return {
    type: "finish",
    unit: bore === undefined ? "wall" : bore === "square" ? "y" : "x",
    bodies: [{
      form: {
        type: "turned",
        ...(bore === undefined ? {} : { wall: true as const }),
        meridian: [...points, points[0]!],
      },
    }],
  };
}

function edgedForm(
  axis: Axis,
  unit: Axis | "shortest",
  corner: number,
  edge: readonly (readonly [at: Length, inset: number, rise?: number])[],
): Finish {
  return {
    type: "finish",
    unit,
    bodies: [{
      form: {
        type: "drawn",
        axis,
        stations: edge.map(([at, inset, rise = 0]) => {
          const half = inset === 0 ? 1 : ([1, mul(-2, inset)] as const);
          return {
            at: rise === 0 ? at : ([at, mul(2, rise)] as const),
            section: { type: "rectangle", half: [half, half], round: mul(2, corner) },
          };
        }),
      },
    }],
  };
}

function workedEdge(
  unit: Axis | "wall",
  edge: readonly (readonly [at: Length, inset: number])[],
  round?: number,
): Finish {
  return {
    type: "finish",
    unit,
    bodies: [{
      form: {
        type: "edge",
        stations: edge.map(([at, inset]) => [at, mul(2, inset)] as const),
        ...(round === undefined ? {} : { round: mul(2, round) }),
      },
    }],
  };
}

function piecedForm(...pieces: readonly Piece[]): Finish {
  const axes = (
    [x, y, z]: Piece["size"],
    scale: number,
  ): NonNullable<Finish["bodies"][number]["size"]> => {
    const measure = (value: FinishMeasure): NonNullable<NonNullable<Finish["bodies"][number]["size"]>["x"]> =>
      typeof value === "number" || !("length" in value)
        ? mul(scale, value)
        : [mul(scale, value[0]), mul(scale, value[1])];
    return { x: measure(x), y: measure(y), z: measure(z) };
  };
  return {
    type: "finish",
    unit: "x",
    bodies: pieces.map(({ dress, size, at, turn }) => ({
      form: dress,
      size: axes(size, 1),
      ...(at ? { at: axes(at, 2) } : {}),
      ...(turn ? { turn } : {}),
    })),
  };
}

function halvedBall(lower: readonly (readonly [radius: number, rise: number])[]): Finish {
  return turnedForm([
    ...lower.map(([radius, rise]) => [radius, mul(0.5, rise)] as const),
    ...[...lower].reverse().slice(1).map(([radius, rise]) => [radius, sub(1, mul(0.5, rise))] as const),
  ]);
}

function windings(count: number, floor: number = 0.8): Finish {
  return turnedForm([
    ...Array.from({ length: count }, (_, turn): Meridian => {
      const at = (share: number) => div(add(turn, share), count);
      return [[floor, at(0)], [1, at(0.3)], [1, at(0.7)]];
    }).flat(),
    [floor, 1],
  ]);
}

function woundGrip(turns: number): Finish {
  return turnedForm([
    [0.9, 0], [1, 0, 0.1], [1, 0, 0.5], [0.95, 0, 0.55],
    ...Array.from({ length: turns }, (_, turn): Meridian => [
      [1, add(0.06, div(mul(0.88, turn), turns))],
      [0.95, add(0.06, div(mul(0.88, add(turn, 0.92)), turns))],
    ]).flat(),
    [1, 1, -0.5], [1, 1, -0.1], [0.9, 1],
  ]);
}

function quilted(unit: Axis, lines: number): Finish {
  return edgedForm("y", unit, 0.4, [
    [0, 0.35], [0, 0.1, 0.1], [0, 0, 0.3],
    ...Array.from({ length: lines }, (_, line) => div(add(line, 1), add(lines, 1)))
      .flatMap((at) => [[sub(at, 0.02), 0], [at, 0.14], [add(at, 0.02), 0]] as const),
    [1, 0, -0.3], [1, 0.1, -0.1], [1, 0.35],
  ]);
}

function rings(from: number, to: number, count: number, floor: number): Meridian {
  const pitch = div(sub(to, from), count);
  return Array.from({ length: count }, (_, ring) => {
    const at = (share: number) => add(from, mul(add(ring, share), pitch));
    return [[1, at(0.2)], [floor, at(0.35)], [floor, at(0.65)], [1, at(0.8)]] as const;
  }).flat();
}

function ribbedForm(
  count: number,
  pitch: readonly (readonly [turn: number, radius: Length])[],
  profile: readonly (readonly [at: Length, u: number, v: number])[],
): Finish {
  return {
    type: "finish",
    unit: "x",
    bodies: [{
      form: {
        type: "drawn",
        axis: "y",
        stations: profile.map(([at, u, v]) => ({
          at,
          section: { type: "ribs", count, pitch },
          scale: [u, v] as const,
        })),
      },
    }],
  };
}

/** Shared high-detail finishes owned by `sport-equipment` templates. */
export const SPORT_DRAWINGS = {
  bar: turnedForm([[0.7, 0], [1, 0, 0.4], [1, 1, -0.4], [0.7, 1]]),
  sheetY: edgedForm("y", "y", 1, [[0, 0.15], [0.15, 0], [0.85, 0], [1, 0.15]]),
  sheetZ: edgedForm("z", "z", 1, [[0, 0.15], [0.15, 0], [0.85, 0], [1, 0.15]]),
  gripSleeve: turnedForm([
    [0.55, 0], [0.55, 0, 0.05], [0.85, 0, 0.05], [0.96, 0, 0.14], [1, 0, 0.3],
    ...rings(0.08, 0.92, 9, 0.94),
    [1, 1, -0.3], [0.96, 1, -0.14], [0.85, 1, -0.05], [0.55, 1, -0.05], [0.55, 1],
  ]),
  baseballBatKnob: turnedForm([[0.55, 0], [0.86, 0.06], [1, 0.3], [1, 0.7], [0.88, 0.92], [0.6, 1]]),
  baseballBatHandle: windings(22, 0.94),
  cricketBatHandle: turnedForm([
    [0.92, 0], [1, 0, 0.12],
    ...Array.from({ length: 24 }, (_, ring): Meridian => [
      [1, add(0.02, mul(0.04, ring))],
      [0.96, add(0.027, mul(0.04, ring))],
      [0.96, add(0.036, mul(0.04, ring))],
      [1, add(0.043, mul(0.04, ring))],
    ]).flat(),
    [1, 1, -0.12], [0.92, 1],
  ]),
  cueCollar: ringForm([
    [1, 0], [1, 0.3], [0.9, 0.34], [0.9, 0.42], [1, 0.46], [1, 0.95], [0.9, 1], [0, 1], [0, 0],
  ]),
  cuePin: turnedForm([
    [1, 0],
    ...Array.from({ length: 8 }, (_, turn): Meridian => [
      [1, div(add(turn, 0.3), 10)],
      [0.8, div(add(turn, 0.75), 10)],
    ]).flat(),
    [1, 0.83], [1, 0.92], [0.7, 1],
  ]),
  cueTip: turnedForm([[1, 0], [1, 0.52], [0.93, 0.7], [0.76, 0.85], [0.5, 0.95], [0.2, 1], [0, 1]]),
  fieldHockeyHandle: woundGrip(18),
  golfClubGrip: turnedForm([
    [0.72, 0], [0.74, 0, 0.04],
    ...Array.from({ length: 20 }, (_, ring): Meridian => {
      const at = add(0.04, mul(0.042, ring));
      const swell = add(0.74, mul(0.011, ring));
      const groove = sub(swell, 0.04);
      return [
        [swell, at], [groove, add(at, 0.012)],
        [groove, add(at, 0.024)], [swell, add(at, 0.036)],
      ] as const;
    }).flat(),
    [0.97, 0.9], [1, 1, -0.4], [1, 1, -0.1], [0.9, 1], [0.16, 1],
  ]),
  golfClubHosel: turnedForm([[1, 0], [1, 0.8], [0.94, 0.82], [0.94, 0.84], [1, 0.86], [0.9, 1]]),
  hammerThrowHead: piecedForm(
    {
      dress: halvedBall([
        [0, 0], [0.1305, 0.0086], [0.2588, 0.0341], [0.3827, 0.0761], [0.5, 0.134],
        [0.7071, 0.2929], [0.866, 0.5], [0.9659, 0.7412], [1, 1],
      ]),
      size: WHOLE,
    },
    { dress: turnedForm([[0.8, 0], [1, 0.3], [1, 0.8], [0.8, 1]]), size: [0.24, 0.06, 0.24], at: [0, 0.47, 0] },
  ),
  hammerThrowHandle: turnedForm([
    [0.6, 0], [0.9, 0, 0.3], [1, 0.1], [0.86, 0.24], [0.94, 0.5], [0.86, 0.76], [1, 0.9], [0.9, 1, -0.3], [0.6, 1],
  ]),
  iceHockeyShaft: edgedForm("y", "z", 0.22, [
    [0, 0], [0.86, 0], [0.8602, 0.05], [0.865, 0.02], [0.985, 0.02], [0.9852, 0], [1, 0, -0.1], [1, 0.05],
  ]),
  javelinCord: windings(26, 0.93),
  kendoKoteCuff: ringForm([
    [0.6, 0], [1, 0, 0.4],
    ...[0.2, 0.4, 0.6, 0.8].flatMap((at) => [[1, sub(at, 0.03)], [0.8, at], [1, add(at, 0.03)]] as const),
    [1, 1, -0.4], [0.6, 1], [0, 1], [0, 0],
  ]),
  kendoMenShoulder: quilted("x", 7),
  kendoMenThroat: quilted("z", 3),
  kendoTareBelt: quilted("z", 2),
  kendoTareFlap: quilted("z", 6),
  lacrosseShaft: ribbedForm(8, [[0, 1]], [
    [0, 1, 1], [0.975, 1, 1], [0.9755, 1.14, 1.14], [0.996, 1.14, 1.14], [1, 1, 1],
  ]),
  poloMalletHead: turnedForm([
    [0, 0], [0.38, 0, 0.075], [0.71, 0, 0.29], [0.92, 0, 0.62], [1, 0, 1],
    [1, 0.3], [0.96, 0.305], [0.96, 0.33], [1, 0.335],
    [1, 0.665], [0.96, 0.67], [0.96, 0.695], [1, 0.7],
    [1, 1, -1], [0.92, 1, -0.62], [0.71, 1, -0.29], [0.38, 1, -0.075], [0, 1],
  ]),
  poloMalletGrip: woundGrip(12),
  relayBatonTube: ringForm([
    [0.55, 0], [0.9, 0, 0.12], [1, 0, 0.5], [1, 1, -0.5], [0.9, 1, -0.12], [0.55, 1], [0, 1, -0.4], [0, 0, 0.4],
  ]),
  shot: halvedBall([
    [0, 0], [0.24, 0], [0.26, 0.05], [0.28, 0.05], [0.3, 0.0461], [0.3827, 0.0761],
    [0.5, 0.134], [0.6088, 0.2066], [0.7071, 0.2929], [0.7934, 0.3912],
    [0.866, 0.5], [0.9239, 0.6173], [0.9659, 0.7412], [0.9914, 0.8695], [1, 1],
  ]),
  surfboardFin: workedEdge("z", [
    [0, 0.6], [0.15, 0.35], [0.35, 0.12], [0.5, 0], [0.65, 0.12], [0.85, 0.35], [1, 0.6],
  ]),
} as const satisfies Readonly<Record<string, Finish>>;

/** Revolved discus body with inlaid side plates and rim undercut. */
export function discusBodyForm(size: {
  readonly flat: Measure;
  readonly seat: Measure;
  readonly thickness: Measure;
  readonly under: Measure;
  readonly over: Measure;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, string> {
  const { flat, seat, thickness, under, over } = size;
  return AutoMovieArchetypeSketch.revolve<string>([
    { x: 0, y: AutoMovieArchetypeMeasure.product([0.04, thickness]) },
    { x: AutoMovieArchetypeMeasure.product([0.7, flat]), y: AutoMovieArchetypeMeasure.product([0.04, thickness]) },
    { x: AutoMovieArchetypeMeasure.product([0.74, flat]), y: 0 },
    { x: flat, y: 0 },
    { x: AutoMovieArchetypeMeasure.product([0.996, seat]), y: under },
    { x: AutoMovieArchetypeMeasure.product([0.996, seat]), y: over },
    { x: flat, y: thickness },
    { x: AutoMovieArchetypeMeasure.product([0.74, flat]), y: thickness },
    { x: AutoMovieArchetypeMeasure.product([0.7, flat]), y: AutoMovieArchetypeMeasure.product([0.96, thickness]) },
    { x: 0, y: AutoMovieArchetypeMeasure.product([0.96, thickness]) },
  ]);
}

/** Revolved baseball bat barrel with rounded tip and cupped end. */
export function batBarrelForm(size: {
  readonly length: Measure;
  readonly barrelLength: Measure;
  readonly tipLength: Measure;
  readonly thick: Measure;
  readonly tip: Measure;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, string> {
  const { length, barrelLength, tipLength, thick, tip } = size;
  const change = AutoMovieArchetypeMeasure.difference(thick, tip);
  const start = AutoMovieArchetypeMeasure.difference(length, tipLength);
  return AutoMovieArchetypeSketch.revolve<string>([
    { x: thick, y: AutoMovieArchetypeMeasure.difference(length, barrelLength) },
    { x: thick, y: start },
    ...[22.5, 45, 67.5].map((angle) => ({
      x: AutoMovieArchetypeMeasure.sum([tip, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.cos(angle), change])]),
      y: AutoMovieArchetypeMeasure.sum([start, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sin(angle), tipLength])]),
    })),
    { x: tip, y: length },
    { x: AutoMovieArchetypeMeasure.product([0.8, tip]), y: length },
    { x: AutoMovieArchetypeMeasure.product([0.6, tip]), y: AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.3, tip])) },
    { x: 0, y: AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.5, tip])) },
  ]);
}

/** Swept kendo do plate with bevelled edge arcs. */
export function kendoDoPlateForm(size: {
  readonly half: Measure;
  readonly wrap: Measure;
  readonly pad: Measure;
  readonly plateHeight: Measure;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, string> {
  const { half, wrap, pad, plateHeight } = size;
  return AutoMovieArchetypeSketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([-0.5, plateHeight]) },
        { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([0.5, plateHeight]) },
      ],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: ([[0, 0], [0.05, 0], [0.055, 0.14], [0.945, 0.14], [0.95, 0], [1, 0]] as const).map(
      ([at, cut]) => {
        const arc = (within: Measure, from: number, to: number) => ({
          center: { x: 0, y: 0 },
          radii: {
            x: AutoMovieArchetypeMeasure.difference(half, AutoMovieArchetypeMeasure.product([within, pad])),
            y: AutoMovieArchetypeMeasure.difference(wrap, AutoMovieArchetypeMeasure.product([within, pad])),
          },
          from,
          to,
          segments: 8,
        });
        return {
          at,
          section: {
            type: "polygon" as const,
            points: [arc(cut, 0, 180), arc(AutoMovieArchetypeMeasure.difference(1, cut), 180, 0)],
          },
        };
      },
    ),
  });
}

const GOLF_ENDS: readonly (readonly [at: number, drawn: number])[] = [
  [0, 1], [0.04, 0.59], [0.12, 0.29], [0.25, 0.09], [0.4, 0],
  [0.6, 0], [0.75, 0.09], [0.88, 0.29], [0.96, 0.59], [1, 1],
];

const GOLF_EDGE = {
  hollow: [[1, 0.6], [0.93, 0.83], [0.7, 1]],
  solid: [[1, 0.8], [0.93, 0.95], [0.8, 1]],
} as const;

const GOLF_DRAWN = {
  hollow: { foot: 0.22, top: 0.28, back: 0.57 },
  solid: { foot: 0.2, top: 0.1, back: 0 },
} as const;

/** Drawn golf club head rounded from heel to toe with lofted face slant. */
export function golfHeadForm(
  half: Measure,
  fall: Measure,
  hollow: boolean,
): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  const kind = hollow ? "hollow" : "solid";
  const { foot, top, back } = GOLF_DRAWN[kind];
  const rising = GOLF_EDGE[kind];
  const side = [
    ...rising,
    ...[...rising].reverse().map(([u, v]) => [-u, v] as const),
    ...rising.map(([u, v]) => [-u, -v] as const),
    ...[...rising].reverse().map(([u, v]) => [u, -v] as const),
  ];
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "drawn",
        axis: "z",
        stations: GOLF_ENDS.map(([at, drawn]) => ({
          at,
          section: {
            type: "polygon",
            points: side.map(([u, v]) => {
              const deep = u < 0
                ? AutoMovieArchetypeMeasure.product([u, AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.product([back, drawn]))])
                : u;
              const high = AutoMovieArchetypeMeasure.product([v, AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.product([v < 0 ? foot : top, drawn]))]);
              const lean = hollow
                ? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([deep, 1])])
                : 1;
              return [
                [0, AutoMovieArchetypeMeasure.sum([
                  AutoMovieArchetypeMeasure.product([deep, half]),
                  AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.product([high, lean])]), fall]),
                ])],
                high,
              ] as const;
            }),
          },
        })),
      },
    }],
  };
}
