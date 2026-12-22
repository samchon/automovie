import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "./AXLE";
import { BICYCLE_STEM_RISE } from "./BICYCLE_STEM_RISE";
import { BICYCLE_UNITS } from "./BICYCLE_UNITS";
import { UPRIGHT } from "./UPRIGHT";

/** Two wheels, a frame, a saddle, handlebars and a crank with its pedals. */
export function createBicycleArchetype(
  params: AutoMovieArchetypeBicycle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBicycle.Affordance,
  AutoMovieArchetypeBicycle.Dimension
> {
  const { location, id, gears, ...fixed } = params;
  type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, AutoMovieArchetypeBicycle.Dimension>;
  type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBicycle.Dimension>;
  const radius = scaled(0.5, { dimension: "wheelDiameter" } as const);
  const headAngle = { dimension: "headAngle" } as const;
  const crank = { dimension: "crank" } as const;
  const bottomBracket = { dimension: "bottomBracket" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const saddleWidth = { dimension: "saddleWidth" } as const;
  const saddleLength = { dimension: "saddleLength" } as const;
  const pedalWidth = { dimension: "pedalWidth" } as const;
  const pedalDepth = { dimension: "pedalDepth" } as const;
  // The turn that lays the stem back below the horizontal, degrees: its rise is
  // `90 + BICYCLE_STEM_RISE - headAngle` above it.
  const stemTurn = difference(headAngle, 90 + BICYCLE_STEM_RISE);
  // The seat tube's lean from upright, degrees.
  const lean = difference({ dimension: "seatAngle" } as const, 90);
  // The handlebar's half-width and the crank arms' place across the frame.
  const handlebar = { dimension: "handlebarWidth" } as const;
  const stance = { dimension: "stance" } as const;

  const bracket: Anchor = {
    part: null,
    offset: { y: bottomBracket },
  };
  const bars: Anchor = {
    part: "saddle",
    align: { y: "max", z: "max" },
    offset: { z: { dimension: "reach" } },
  };
  const steerer: Anchor = {
    ...bars,
    turn: { x: stemTurn },
    reach: { z: { operator: "*", left: -1, right: { dimension: "stem" } } },
  };
  const cluster: Anchor = {
    part: "saddle",
    align: { y: "max" },
    offset: { y: -0.1, z: 0.02 },
  };
  const tubes: readonly (readonly [
    string,
    Anchor,
    Anchor,
  ])[] = [
    ["seat-tube", bracket, { part: "saddle", align: { y: "min" } }],
    ["down-tube", bracket, steerer],
    ["top-tube", cluster, steerer],
    [
      "chain-stay",
      bracket,
      // Back at the axle's height until the stay's length from the bracket.
      {
        part: null,
        cast: {
          from: { part: null, offset: { y: radius } },
          toward: { x: 0, y: 0, z: -1 },
          stop: { distance: { dimension: "chainstay" }, from: bracket },
        },
      },
    ],
    ["seat-stay", cluster, { part: "chain-stay", align: { y: "max" } }],
    [
      "fork",
      steerer,
      // Down beside the steering axis, the fork's offset ahead, to the axle's height.
      {
        part: null,
        cast: {
          from: {
            part: "stem",
            align: { y: "min" },
            axes: "model",
            turn: { x: sum(headAngle, 90) },
            reach: { z: scaled(-1, { dimension: "forkOffset" } as const) },
          },
          stop: { plane: { part: null, offset: { y: radius } } },
        },
      },
    ],
    ["stem", steerer, bars],
  ];
  const wheels = [
    { id: "wheel-rear", spin: "rearSpin", stay: "chain-stay" },
    { id: "wheel-front", spin: "frontSpin", stay: "fork" },
  ] as const;
  const cranks = [
    { side: "left", sign: 1, pedal: "leftPedal", inner: "min" },
    { side: "right", sign: -1, pedal: "rightPedal", inner: "max" },
  ] as const;
  return {
    id: id ?? "bicycle",
    type: "model",
    location,
    name: "bicycle",
    draw: {
      family: "bicycle",
      seed,
      units: BICYCLE_UNITS,
      fixed,
      limits: {
        wheelDiameter: LENGTH, forkOffset: LENGTH, bottomBracket: LENGTH,
        crank: LENGTH, stance: LENGTH, saddleHeight: LENGTH, saddleWidth: LENGTH,
        reach: LENGTH, handlebarWidth: LENGTH, gripDiameter: LENGTH,
        chainstay: LENGTH, saddleLength: LENGTH, pedalWidth: LENGTH, pedalDepth: LENGTH,
        headAngle: ANGLE, seatAngle: ANGLE, lean: ANGLE,
        mass: {
          minimum: 0, maximum: null, open: "minimum", required: true,
          unit: "kg", source: "A complete bicycle has positive mass.",
        },
        ...(params.stem === undefined ? {} : { stem: LENGTH }),
      },
      choices: params.stem === undefined ? {
        // Syncros RR 2.0 model 288123, -6 degrees, eight stock lengths.
        // https://www.syncros.com/in/en/product/syncros-rr-2-0-stem
        stemSize: {
          options: {
            "70mm": { figures: { stem: 0.07 } },
            "80mm": { figures: { stem: 0.08 } },
            "90mm": { figures: { stem: 0.09 } },
            "100mm": { figures: { stem: 0.1 } },
            "110mm": { figures: { stem: 0.11 } },
            "120mm": { figures: { stem: 0.12 } },
            "130mm": { figures: { stem: 0.13 } },
            "140mm": { figures: { stem: 0.14 } },
          },
        },
      } : undefined,
    },
    runningGear: {
      type: "two-wheel",
      wheelbase: { along: "z", from: "rearSpin", to: "frontSpin" },
      rear: { along: "z", from: "rearSpin" },
      caster: difference(90, headAngle),
      lean: { dimension: "lean" },
      wheels: [
        { spin: "frontSpin", radius: { along: "y", to: "frontSpin" } },
        { spin: "rearSpin", radius: { along: "y", to: "rearSpin" } },
      ],
      chain: {
        crank: "crank",
        driven: "rearSpin",
        gears,
      },
    },
    parts: [
      ...wheels.flatMap((wheel): Element[] => [
        {
          id: wheel.id,
          shape: {
            type: "strut",
            radius,
            from: {
              part: wheel.stay,
              align: { y: "max" },
              axes: "model",
              offset: { x: -0.012 },
            },
            to: {
              part: wheel.stay,
              align: { y: "max" },
              axes: "model",
              offset: { x: 0.012 },
            },
          },
          color: "#22262b",
          // A spoked wheel fills an authored fifth of the disc that stands for it.
          density: 0.2,
          surface: "rubber",
        },
        {
          id: `${wheel.id}-marker`,
          shape: {
            type: "box",
            width: 0.028,
            height: scaled(0.76, radius),
            depth: 0.008,
          },
          color: "#8a8d91",
        },
      ]),
      ...tubes.map(
        ([tube, from, to]): Element => ({
          id: tube,
          shape: { type: "strut", radius: 0.016, from, to },
          color: "#b8412f",
        }),
      ),
      {
        id: "saddle",
        shape: {
          type: "box",
          width: saddleWidth,
          height: 0.03,
          depth: saddleLength,
        },
        color: "#22262b",
      },
      {
        id: "handlebar",
        shape: {
          type: "strut",
          radius: scaled(0.5, gripDiameter),
          from: {
            part: "stem",
            align: { y: "max" },
            axes: "model",
            offset: { x: scaled(-0.5, handlebar) },
          },
          to: {
            part: "stem",
            align: { y: "max" },
            axes: "model",
            offset: { x: scaled(0.5, handlebar) },
          },
        },
        color: "#55595f",
      },
      ...cranks.flatMap(({ side, sign }): Element[] => [
        {
          id: `crank-${side}`,
          shape: {
            type: "strut",
            radius: 0.01,
            from: {
              part: "seat-tube",
              align: { y: "min" },
              axes: "model",
              offset: { x: scaled(sign / 2, stance) },
            },
            to: {
              part: "seat-tube",
              align: { y: "min" },
              axes: "model",
              offset: {
                x: scaled(sign / 2, stance),
                y: scaled(sign, crank),
              },
            },
          },
          color: "#8a8d91",
        },
        {
          id: `pedal-${side}`,
          shape: {
            type: "box",
            width: pedalWidth,
            height: 0.02,
            depth: pedalDepth,
          },
          color: "#22262b",
        },
      ]),
    ],
    connections: [
      {
        parent: {
          ...bracket,
          turn: { x: lean },
          reach: { y: { dimension: "saddleHeight" } as const },
        },
        child: {
          part: "saddle",
          align: { y: "max" },
          turn: { x: lean },
        },
      },
      ...wheels.map((wheel) => ({
        parent: {
          part: wheel.stay,
          align: { y: "max" as const },
          offset: { y: scaled(0.45, radius) },
          ...UPRIGHT,
        },
        child: { part: `${wheel.id}-marker` },
      })),
      ...cranks.map(({ side, inner }) => ({
        parent: {
          part: `crank-${side}`,
          align: { y: "max" as const },
          ...UPRIGHT,
        },
        child: {
          part: `pedal-${side}`,
          align: { x: inner, y: "max" as const },
        },
      })),
    ],
    joints: [
      ...wheels.map((wheel) => ({
        id: wheel.spin,
        kind: "knob" as const,
        at: { part: wheel.stay, align: { y: "max" as const }, ...AXLE },
        travel: 360,
        carries: [wheel.id, `${wheel.id}-marker`],
      })),
      {
        id: "crank",
        kind: "crank",
        at: {
          part: null,
          offset: { x: scaled(0.5, stance), y: bottomBracket },
          ...AXLE,
        },
        radius: crank,
        carries: ["crank-left", "crank-right"],
      },
      ...cranks.map(({ side }) => ({
        id: `${side}Spindle` as const,
        kind: "crank" as const,
        at: { part: `pedal-${side}`, align: { y: "max" as const }, ...AXLE },
        rides: "crank" as const,
        follows: { type: "ratio" as const, id: "crank", ratio: -1 },
        carries: [],
      })),
      ...cranks.map(({ side, pedal }) => ({
        id: pedal,
        kind: "pedal" as const,
        at: { part: `pedal-${side}`, align: { y: "max" as const } },
        width: pedalWidth,
        depth: pedalDepth,
        carries: [`pedal-${side}`],
        rides: `${side}Spindle` as const,
      })),
    ],
    sites: [
      {
        id: "saddle",
        kind: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: saddleLength,
        width: saddleWidth,
        astride: true,
        // The rider's feet rest on the two pedals the crank carries.
        footrests: { left: "leftPedal", right: "rightPedal" },
      },
      ...(
        [
          ["leftGrip", 1, "max"],
          ["rightGrip", -1, "min"],
        ] as const
      ).map(([grip, sign, end]) => ({
        id: grip,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: "handlebar",
          align: { y: end },
          offset: { x: -0.06 * sign },
          ...UPRIGHT,
        },
        grip: "power" as const,
        aperture: gripDiameter,
        length: 0.12,
      })),
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
      ground: "asphalt",
    },
  };
}

const LENGTH = {
  minimum: 0, maximum: null, open: "minimum", required: true,
  unit: "m", source: "Positive frame, wheel and contact dimensions.",
} as const;

const ANGLE = {
  minimum: 0, maximum: 90, open: "minimum", required: true,
  unit: "degrees", source: "Forward road geometry measured from horizontal and lean from upright.",
} as const;
