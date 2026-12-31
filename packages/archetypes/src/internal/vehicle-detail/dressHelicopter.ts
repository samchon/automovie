import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { crowned } from "../detail-forms/crowned";
import { dressModel } from "../detail-forms/dressModel";
import { pocket } from "../detail-forms/pocket";
import { ribbed } from "../detail-forms/ribbed";
import { slab } from "../detail-forms/slab";
import { slabForm } from "../detail-forms/slabForm";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { FOIL } from "./FOIL";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** Dress a helicopter: its hull, doors, rotor head, blades, skids and controls. */
export function dressHelicopter(
  model: Model,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
  hull: IHull,
): Model {
  if (detail !== "high") return model;
  const { form, group } = head(hull.blades);
  return dressModel({ ...model, groups: [...(model.groups ?? []), group] }, detail, ROWS, () => [
    ...hull.cabin(),
    { part: "engine-bay", form: engineBay(hull) },
    { part: "tailboom", form: tailboom(hull) },
    { part: "fin", form: fin(hull.fin) },
    { part: "mast", form: mast(hull.roof) },
    { part: "rotor-hub", form },
    { part: "rotor-blade", form: airfoil },
    { part: "tail-blade", form: airfoil },
  ]);
}
type Dimension = AutoMovieArchetypeHelicopter.Dimension;
type Value = IDetailForm.Length<Dimension>;
type Model = IAutoMovieModelDeclaration<AutoMovieArchetypeHelicopter.Affordance, Dimension>;

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

/** Where the hull of a helicopter runs, in the lengths of its declaration. */
interface IHull {
  /** Places along the hull: the cabin's back, the engine's end and the tail rotor. */
  readonly back: Value;
  readonly stern: Value;
  readonly tail: Value;

  readonly floor: Value;
  readonly roof: Value;
  readonly half: Value;

  /** Height of the boom's middle, and half its thickness at both of its ends. */
  readonly boom: Value;
  readonly boomHalf: Value;
  readonly boomTip: Value;

  readonly fin: Value;

  /** How many blades the main rotor has. */
  readonly blades: number;

  /** What the cabin shows. */
  readonly cabin: () => readonly Drawing[];
}

/** A pedal plate across Z with three ribs on both faces. */
const pedal: IDetailForm.Dress = bodies(
  slab("z", [
    [-0.36, 0, 0.6],
    [0.36, 0, 0.6],
  ]),
  ...[-0.28, 0, 0.28].map((y) => block([[-0.36, 0.36], [difference<never>(y, 0.06), sum<never>(y, 0.06)], [-0.5, 0.5]], "x")),
);

/** An instrument stand whose dials lie sunk in the face toward the seats, under a hood. */
const dials: IDetailForm.Dress = bodies(
  slab("z", [[-0.36, 0.04, 0.1], [0.5, 0, 0.1]], [
    ...[0.34, 0.12].flatMap((y) => [-0.22, 0.22].map((x) =>
      pocket(-0.36, -0.26, [[x, -0.24], [x, 0.24]], [[y, -0.24], [y, 0.24]], 0.2))),
    pocket(-0.36, -0.28, [-0.36, 0.36], [-0.36, -0.08], 0.06),
  ]),
  block([[-0.48, 0.48], [[0.5, -0.12], 0.5], [-0.5, 0]], "z", 0.05),
);

/**
 * A skid's tube, whose front end is bent up by four of its radii. A least turn from upright
 * leaves Z up along it. A design choice.
 */
const runner: IDetailForm.Dress = {
  type: "finish",
  unit: "x",
  bodies: [{ form: {
    type: "swept",
    // The cut end, square to its slope, keeps to the length of the skid.
    spine: { type: "line", points: [[0, [-1, 0.707], [0, 4]], [0, [-1, 4.707], 0], [0, 1, 0]], first: "x", bend: 3.6 },
    stations: [{ at: 0, section: { type: "ellipse", half: [1, 1] } }],
  } }],
};

const ROWS: readonly IDetailForm.Row[] = [
  [/^cabin-roof$/, crowned("z", [-0.3, 0.3])],
  [
    /^cabin-back$/,
    ribbed("z", [
      [-0.5, -0.44],
      [-0.05, 0.05],
      [0.44, 0.5],
    ]),
  ],
  [
    /^nose-(plate|pane)$/,
    bodies(
      slab("z", [
        [-0.5, 0, 0.5],
        [0.5, 0.5, 0.5],
      ]),
    ),
  ],
  [/-door-(handle|pull)$/, BODY_DRESS.cast],
  [/-seat$/, softPad("y")],
  [/-seat-back$/, softPad("z")],
  [/-seat-base$/, BODY_DRESS.pedestal],
  [/-pedal$/, pedal],
  [/-(cyclic|collective)-grip$/, WHEEL_DRESS.grip],
  [/^console$/, dials],
  [/-skid$/, runner],
  [/-cross-tube$/, WHEEL_DRESS.bar],
  [/^tail-shaft$/, ROUND_DRESSES.bar],
];

/** An oval section of the hull, squarer with a greater power. */
const oval = (half: Value, rise: Value, middle: Value, power: number) => ({
  type: "superellipse" as const,
  right: half,
  left: half,
  up: rise,
  down: rise,
  exponents: {
    upperRight: power,
    upperLeft: power,
    lowerLeft: power,
    lowerRight: power,
  },
  centre: { x: 0, y: middle },
});

const along = (from: Value, to: Value, height: Value) => ({
  points: [
    { x: 0, y: height, z: from },
    { x: 0, y: height, z: to },
  ],
  normal: { x: 1, y: 0, z: 0 },
});

/** From the square back of the cabin to the round foot of the boom. */
const engineBay = (
  { back, stern, floor, roof, half, boomHalf, boom }: IHull,
): Drawing["form"] =>
  AutoMovieArchetypeSketch.sweep<Dimension>({
    spine: along(stern, back, 0),
    walls: "smooth",
    stations: [
      { at: 0, section: oval(boomHalf, boomHalf, boom, 3) },
      {
        at: 1,
        section: oval(
          half,
          scaled(0.5, difference(roof, floor)),
          scaled(0.5, sum(floor, roof)),
          10,
        ),
      },
    ],
  });

/** A round boom with a low band round each of its frames. */
const tailboom = (
  { stern, tail, boom, boomHalf, boomTip }: IHull,
): Drawing["form"] =>
  AutoMovieArchetypeSketch.sweep<Dimension>({
    spine: along(tail, stern, boom),
    stations: [
      { at: 0, section: oval(boomTip, boomTip, 0, 3) },
      { at: 1, section: oval(boomHalf, boomHalf, 0, 3) },
    ],
    scale: [
      { at: 0, value: 1 },
      ...[0.2, 0.4, 0.6, 0.8].flatMap((at) => [
        { at: difference<never>(at, 0.008), value: 1 }, { at: difference<never>(at, 0.006), value: 1.04 },
        { at: sum<never>(at, 0.006), value: 1.04 }, { at: sum<never>(at, 0.008), value: 1 },
      ]),
      { at: 1, value: 1 },
    ],
  });

/** The fin's outline cut round at its points, thin at its edges. */
function fin(reach: Value): Drawing["form"] {
  const outline = [
    [-0.9, 0],
    [0.9, 0],
    [0.95, 0.03],
    [0.93, 0.07],
    [0.07, 0.93],
    [0, 0.96],
    [-0.07, 0.93],
    [-0.93, 0.07],
    [-0.95, 0.03],
  ] as const;
  const section = (station: number, share: number) => AutoMovieArchetypeSketch.section<Dimension>(
    scaled(station, quantity("finThickness")),
    outline.map(([y, z]) => ({
      point: [scaled(scaled<never>(share, z), reach), scaled(scaled<never>(share, y), reach)] as const,
      corner: true,
    })),
  );
  return AutoMovieArchetypeSketch.loft<Dimension>(
    [section(-0.5, 0.97), section(-0.2, 1), section(0.2, 1), section(0.5, 0.97)],
    {
      type: "straight",
      origin: { x: 0, y: 0, z: 0 },
      u: { x: 0, y: 0, z: 1 },
      v: { x: 0, y: 1, z: 0 },
    },
  );
}

/** Radii and heights of the mast from its fairing on the roof through the swashplate up into the hub. */
const MAST = [
  [2, 0],
  [1.9, 0.08],
  [1.4, 0.3],
  [1.05, 0.4],
  [1, 0.42],
  [1, 0.56],
  [1.8, 0.58],
  [1.8, 0.62],
  [1.1, 0.63],
  [1.1, 0.64],
  [1.8, 0.65],
  [1.8, 0.69],
  [1, 0.71],
  [1, 1],
] as const;

function mast(roof: Value): Drawing["form"] {
  const length = difference<Dimension>(
    difference<Dimension>(quantity("height"), quantity("hubRadius")),
    roof,
  );
  return AutoMovieArchetypeSketch.revolve<Dimension>(MAST.map(([radius, at]) =>
    ({ x: scaled(radius, quantity("mastRadius")), y: scaled(difference<never>(at, 0.5), length) })));
}

/** Radii and heights of the rotor head's turned block and its cap, in radii of the hub. */
const HEAD = [
  [0.4, -1],
  [0.44, -0.6],
  [0.6, -0.5],
  [0.64, -0.3],
  [0.64, 0.3],
  [0.6, 0.45],
  [0.4, 0.5],
  [0.4, 0.7],
  [0.34, 0.9],
  [0.2, 0.98],
  [0, 1],
] as const;

/** The rotor head, with a grip and a pitch horn for each blade. */
function head(blades: number): {
  form: Drawing["form"];
  group: IAutoMovieModelDeclaration.IGroup<Dimension>;
} {
  const radius = quantity<Dimension>("hubRadius");
  const box = (width: number, height: number, depth: number) => AutoMovieArchetypeSketch.bevel<Dimension>(
    {
      width: scaled(width, radius),
      height: scaled(height, radius),
      depth: scaled(depth, radius),
      inset: scaled(0.06, radius),
    },
  );
  const [grip, horn] = [box(0.6, 0.5, 1), box(0.7, 0.16, 0.2)];
  type Scoped = Dimension | IAutoMovieCountedGroup.Index;
  const y = sum<Scoped>(90, { operator: "/", left: scaled<Scoped>(360, { dimension: "{blade}" }), right: blades });
  return {
    form: AutoMovieArchetypeSketch.group<Dimension>([
      { form: AutoMovieArchetypeSketch.revolve<Dimension>(HEAD.map(([x, y]) => ({ x: scaled(x, radius), y: scaled(y, radius) }))) },
    ]),
    group: {
      index: "blade",
      count: { name: "mainBlades", value: blades, least: 2, reason: "A rotor's blades balance each other." },
      each: {
        drawingBodies: {
          "rotor-hub": [
            { form: grip, turn: { y }, reach: { z: scaled(0.72, radius) } },
            { form: horn, turn: { y }, reach: { x: scaled(0.5, radius), y: scaled(-0.12, radius), z: scaled(0.8, radius) } },
          ],
        },
      },
    },
  };
}

/** A blade from its narrow root past the cuff to its cut tip. */
const airfoil: IDetailForm.Dress = slabForm("z", FOIL, [
  [0, 0.45, 1],
  [0.07, 0.45, 1],
  [0.13, 1, 1],
  [0.985, 1, 1],
  [1, 0.88, 0.6],
]);
