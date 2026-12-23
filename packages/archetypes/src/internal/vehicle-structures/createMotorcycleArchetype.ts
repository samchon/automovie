import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "./AXLE";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { MOTORCYCLE_MODELS } from "./MOTORCYCLE_MODELS";
import { MOTORCYCLE_REFERENCE } from "./MOTORCYCLE_REFERENCE";
import { MOTORCYCLE_UNITS } from "./MOTORCYCLE_UNITS";
import { UPRIGHT } from "./UPRIGHT";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";

type Dimension = AutoMovieArchetypeMotorcycle.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
type Bar = Bind<IBarRow>;
type Box = Bind<IBoxRow>;
type Anchor = Bind<IAutoMovieModelAnchor>;

const LENGTH = {
  required: true, minimum: 0, maximum: null, open: "minimum",
  unit: "m", source: "Positive rider contact and frame dimensions.",
} as const;

/** A turn that stops short of a quarter turn, as a lock, a lean and a rake do. */
const TURN = {
  required: true, minimum: 0, maximum: 90, open: "both",
  unit: "degrees", source: "A turn from the straight or upright machine.",
} as const;

/** What a machine of no read maker states of itself. */
const SPECIMEN = {
  ...authoredLimits<Dimension>(MOTORCYCLE_UNITS, {
    seatHeight: "The seat stands above the ground.",
    wheelbase: "The axles stand apart.",
    width: "The handlebar has a length.",
    wheelDiameter: "The rear wheel has a size.",
    frontWheelDiameter: "The front wheel has a size.",
    tyreWidth: "The rear tyre has a width.",
    frontTyreWidth: "The front tyre has a width.",
    trail: "The steering axis meets the ground ahead of the front tyre's contact.",
    groundClearance: "The body hangs above the ground.",
    mass: "The machine has a mass.",
  }),
  rake: TURN,
} as const;

/** Authored thickness of the seat, metres. */
const SEAT: number = 0.06;

/** Authored thickness of a scooter's floorboard, metres. */
const BOARD: number = 0.03;

/** Authored radius of a fork leg and of the swingarm, metres. */
const STAY: number = 0.018;

/** Authored length of the steering stem that shows at either end of the head tube, metres. */
const STEM: number = 0.04;

/** Authored length of a motorcycle's head tube, metres. */
const HEAD: number = 0.14;

/** Authored radius of the frame's tubes, the head tube and the neck to it, metres. */
const TUBE: number = 0.025;

/** Authored room between a scooter's front shield and its steering axis, metres. */
const SHIELD: number = 0.03;

/** The parts that turn with the handlebar beside the front wheel. */
const STEERED = [
  "front-axle", "fork-left", "fork-right", "yoke", "yoke-stem", "stem", "riser", "handlebar",
] as const;

/** Declare the selected vehicle and its rider contacts. */
export function createMotorcycleArchetype(
  params: AutoMovieArchetypeMotorcycle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMotorcycle.Affordance,
  AutoMovieArchetypeMotorcycle.Dimension
> {
  const { kind, id, location, model, ...stated } = params;
  const scooter = kind === "scooter";
  const fixed = {
    ...MOTORCYCLE_REFERENCE.both,
    ...MOTORCYCLE_REFERENCE[kind],
    ...stated,
  };
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "motorcycle",
    units: MOTORCYCLE_UNITS,
    seed,
    fixed,
    limits: {
      gripDiameter: LENGTH, footrestHeight: LENGTH,
      seatWidth: LENGTH, seatDepth: LENGTH, forkRise: LENGTH, forkBack: LENGTH,
      bodyWidth: LENGTH, tyreGap: LENGTH, seatBack: LENGTH, steeringLock: TURN, lean: TURN,
      ...(scooter
        ? { boardWidth: LENGTH, shieldThickness: LENGTH, pedestal: LENGTH }
        : { pegRadius: LENGTH, pegAhead: LENGTH, pegLength: LENGTH }),
    },
    constraints: [
      {
        terms: { bodyWidth: 0.5, tyreWidth: -0.5, tyreGap: -1 },
        minimum: STAY,
        reason: "The swingarm passes beside the rear tyre and meets the body.",
      },
      {
        terms: { seatHeight: 1, groundClearance: -1 },
        minimum: 2 * SEAT,
        reason: "The body stands between the ground clearance and the seat.",
      },
      ...(scooter
        ? [
            {
              terms: { footrestHeight: 1, groundClearance: -1 },
              minimum: BOARD,
              reason: "The floorboard lies no lower than the machine's ground clearance.",
            },
            {
              terms: {
                wheelbase: 0.5, frontWheelDiameter: -0.5, tyreGap: -1,
                seatBack: 1, pedestal: -1, shieldThickness: -1,
              },
              minimum: 0.1,
              reason: "The floorboard has room for the feet between the pedestal and the shield.",
            },
          ]
        : [
            {
              terms: { footrestHeight: 1, pegRadius: -2, groundClearance: -1 },
              minimum: 0,
              reason: "The pegs stand no lower than the body they are fixed to.",
            },
            {
              terms: { pegLength: 1 },
              minimum: 0.1,
              reason: "A peg is long enough for a sole.",
            },
          ]),
    ],
    choices: {
      kind: {
        value: kind,
        options: {
          motorcycle: {
            choices: { model: { value: model, options: {
              cb500Hornet: { figures: MOTORCYCLE_MODELS.motorcycle.cb500Hornet! },
              mt07: { figures: MOTORCYCLE_MODELS.motorcycle.mt07! },
              specimen: { limits: SPECIMEN },
            } } },
          },
          scooter: {
            choices: { model: { value: model, options: {
              pcx125: { figures: MOTORCYCLE_MODELS.scooter.pcx125! },
              specimen: { limits: SPECIMEN },
            } } },
          },
        },
      },
    },
  };
  const wheelbase = { dimension: "wheelbase" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const peg = { dimension: "pegRadius" } as const;
  const rearRadius = { operator: "*", left: 0.5, right: { dimension: "wheelDiameter" } } as const;
  const seatStation = scaled(-1, { dimension: "seatBack" } as const);
  const tyreGap = { dimension: "tyreGap" } as const;
  const bodyWidth = { dimension: "bodyWidth" } as const;
  const boardWidth = { dimension: "boardWidth" } as const;
  const shieldThickness = { dimension: "shieldThickness" } as const;
  const pegLength = { dimension: "pegLength" } as const;
  const lock = { dimension: "steeringLock" } as const;
  // The body ends the stated gap off either tyre. A scooter's board and shield
  // take the span between the seat's pedestal and the front tyre.
  const frontRadius = { operator: "*", left: 0.5, right: { dimension: "frontWheelDiameter" } } as const;
  const axle = { operator: "*", left: 0.5, right: wheelbase } as const;
  const rearAxle = { operator: "*", left: -0.5, right: wheelbase } as const;
  const footrestHeight = { dimension: "footrestHeight" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const seatWidth = { dimension: "seatWidth" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const rear = {
    operator: "+", left: rearAxle, right: { operator: "+", left: rearRadius, right: tyreGap },
  } as const;
  const frontLimit = {
    operator: "-", left: axle, right: { operator: "+", left: frontRadius, right: tyreGap },
  } as const;
  const front: Bind<number> = scooter
    ? sum(seatStation, { dimension: "pedestal" } as const)
    : frontLimit;
  const boardDepth = difference(difference(frontLimit, front), shieldThickness);
  const under = { dimension: "groundClearance" } as const;
  const handle = { operator: "+", left: seatHeight, right: { dimension: "forkRise" } } as const;
  const reach = { operator: "-", left: axle, right: { dimension: "forkBack" } } as const;
  const halfbar = { operator: "*", left: 0.5, right: { dimension: "width" } } as const;
  const pegHeight = { operator: "-", left: footrestHeight, right: peg } as const;
  const pegStation = sum(seatStation, { dimension: "pegAhead" } as const);
  const sides = [
    { side: "left", sign: 1, end: "max" },
    { side: "right", sign: -1, end: "min" },
  ] as const;

  // The steering axis, `+Y` up along it, leaning back by the rake from the
  // ground the trail ahead of the front tyre's contact.
  const raked: Bind<IAutoMovieModelAnchor["turn"]> = {
    x: scaled(-1, { dimension: "rake" } as const),
  };
  const ground: Anchor = {
    part: null,
    offset: { z: sum(axle, { dimension: "trail" } as const) },
    turn: raked,
  };
  // Square to that axis, the plane of the handlebar.
  const bridge: Anchor = { part: null, offset: { y: handle, z: reach }, turn: raked };
  // A place on the axis, so far along it from that plane.
  const steerer = (along: number): Anchor => ({
    part: null,
    cast: { from: ground, stop: { plane: bridge } },
    offset: { y: along },
  });
  // A motorcycle's fork legs run up to the handlebar's plane; a scooter's end
  // over the tyre, from where one stem goes on.
  const crown: Anchor = scooter
    ? {
        part: "front-axle",
        axes: "model",
        turn: raked,
        reach: { y: sum(sum(frontRadius, tyreGap), STAY) },
      }
    : bridge;
  // Where the axis comes free of a scooter's front shield.
  const throat: Anchor = {
    part: null,
    cast: {
      from: ground,
      stop: { plane: { part: null, offset: { z: sum(frontLimit, SHIELD) }, turn: { x: 90 } } },
    },
  };
  const shieldStation = difference(frontLimit, scaled(0.5, shieldThickness));
  const boardUnder = difference(footrestHeight, BOARD);
  // How far a leg's middle stands to the side of its tyre's.
  const beside = (end: "front" | "rear"): Bind<number> =>
    sum(
      scaled(0.5, { dimension: end === "front" ? "frontTyreWidth" : "tyreWidth" } as const),
      sum(tyreGap, STAY),
    );

  // The front axle's place, the handlebar's height and station and half-width,
  // and the pegs' height and station.
  const bars: Bar[] = [
    ...(
      [
        ["wheel-front", frontRadius, axle, "frontTyreWidth"],
        ["wheel-rear", rearRadius, rearAxle, "tyreWidth"],
      ] as const
    ).map(
      ([wheel, radius, z, dimension]): Bar => ({
        id: wheel,
        radius,
        from: { part: null, offset: { x: scaled(-0.5, { dimension } as const), y: radius, z } },
        to: { part: null, offset: { x: scaled(0.5, { dimension } as const), y: radius, z } },
        color: "#22262b",
        surface: "rubber",
      }),
    ),
    // Two legs straddle the tyre. Each end seats on a transverse axle.
    ...(["front", "rear"] as const).flatMap((end): Bar[] => [
      {
        id: `${end}-axle`,
        radius: 0.012,
        from: {
          part: `wheel-${end}`,
          axes: "model",
          offset: { x: scaled(-1, sum(beside(end), STAY)) },
        },
        to: { part: `wheel-${end}`, axes: "model", offset: { x: sum(beside(end), STAY) } },
        color: "#8a8d91",
      },
      ...sides.map(({ side, sign }): Bar => {
        const x = scaled(sign, beside(end));
        const from: Anchor = { part: `${end}-axle`, axes: "model", offset: { x } };
        return {
          id: `${end === "front" ? "fork" : "swingarm"}-${side}`,
          radius: STAY,
          from,
          to: end === "front"
            ? { part: null, cast: { from: { ...from, turn: raked }, stop: { plane: crown } } }
            : { part: "body", align: { z: "min" }, offset: { x } },
          color: "#8a8d91",
        };
      }),
    ]),
    {
      id: "yoke",
      radius: STAY,
      from: { part: "fork-right", align: { y: "max" } },
      to: { part: "fork-left", align: { y: "max" } },
      color: "#55595f",
    },
    {
      // From the yoke back to the steering axis.
      id: "yoke-stem",
      radius: 0.012,
      from: { part: "yoke" },
      to: scooter
        ? { part: null, cast: { from: ground, stop: { plane: crown } }, offset: { y: STAY } }
        : steerer(-STEM / 2),
      color: "#55595f",
    },
    {
      // Turns inside the head tube, half of which it runs through.
      id: "stem",
      radius: 0.012,
      from: { part: "head-tube" },
      to: steerer(0),
      color: "#55595f",
    },
    {
      // From the steering axis forward to the handlebar.
      id: "riser",
      radius: 0.012,
      from: steerer(-STEM / 2),
      to: { part: "handlebar" },
      color: "#55595f",
    },
    {
      // Fixed to the frame, round the stem it lets turn.
      id: "head-tube",
      radius: TUBE,
      from: scooter ? throat : steerer(-STEM - HEAD),
      to: steerer(-STEM),
      color: "#a33a2c",
    },
    {
      // On a motorcycle it is rooted in the body, its own radius below the top and
      // behind the front.
      id: "neck",
      radius: TUBE,
      from: scooter
        ? { part: "shield", align: { y: "max" } }
        : { part: "body", align: { y: "max", z: "max" }, offset: { y: -TUBE, z: -TUBE } },
      to: scooter ? { part: "head-tube" } : { part: "head-tube", align: { y: "min" } },
      color: "#a33a2c",
    },
    ...(scooter
      ? [
          {
            // From the fork's crown up into the head tube, to meet the stem there.
            id: "stem-lower",
            radius: 0.012,
            from: { part: null, cast: { from: ground, stop: { plane: crown } } },
            to: { part: "head-tube" },
            color: "#55595f",
          } satisfies Bar,
          {
            // Upright from the floorboard's underside to the head tube's lower end.
            id: "shield",
            section: { width: boardWidth, depth: shieldThickness },
            from: { part: null, offset: { y: boardUnder, z: shieldStation } },
            to: {
              part: null,
              cast: {
                from: { part: null, offset: { y: boardUnder, z: shieldStation } },
                stop: { plane: { part: "head-tube", align: { y: "min" }, ...UPRIGHT } },
              },
            },
            color: "#a33a2c",
          } satisfies Bar,
        ]
      : []),
    {
      id: "handlebar",
      radius: { operator: "*", left: 0.5, right: gripDiameter },
      from: {
        part: null,
        offset: { x: { operator: "*", left: -1, right: halfbar }, y: handle, z: reach },
      },
      to: { part: null, offset: { x: halfbar, y: handle, z: reach } },
      color: "#55595f",
    },
    ...(scooter
      ? []
      : sides.map(
          ({ side, sign }): Bar => ({
            id: `peg-${side}`,
            radius: peg,
            from: {
              part: null,
              offset: { x: scaled(sign / 2, bodyWidth), y: pegHeight, z: pegStation },
            },
            to: {
              part: null,
              offset: {
                x: scaled(sign, sum(scaled(0.5, bodyWidth), pegLength)),
                y: pegHeight,
                z: pegStation,
              },
            },
            color: "#55595f",
          }),
        )),
  ];
  const boxes: Box[] = [
    {
      id: "seat",
      size: [seatWidth, SEAT, seatDepth],
      on: { part: null, offset: { y: seatHeight, z: seatStation } },
      by: { y: "max" },
      color: "#22262b",
    },
    {
      id: "body",
      size: [bodyWidth, difference(difference(seatHeight, under), SEAT), difference(front, rear)],
      on: { part: null, offset: { y: under, z: rear } },
      by: { y: "min", z: "min" },
      color: "#a33a2c",
    },
    ...(scooter
      ? ([
          {
            id: "floorboard",
            size: [boardWidth, BOARD, boardDepth],
            on: {
              part: null,
              offset: { y: footrestHeight, z: front },
            },
            by: { y: "max", z: "min" },
            color: "#55595f",
          },
        ] satisfies Box[])
      : []),
  ];
  const placed = declareBoxes<Dimension>(boxes);
  return {
    id: id ?? "motorcycle",
    type: "model",
    location,
    name: kind,
    draw,
    runningGear: {
      type: "two-wheel",
      wheelbase,
      rear: axle,
      caster: { dimension: "rake" },
      fork: "steering",
      lean: { dimension: "lean" },
      wheels: [
        { spin: "frontSpin", radius: frontRadius },
        { spin: "rearSpin", radius: rearRadius },
      ],
    },
    parts: [...declareBars<Dimension>(bars), ...placed.parts],
    connections: placed.connections,
    joints: [
      {
        id: "steering",
        kind: "hinge",
        at: steerer(0),
        travel: lock,
        reverse: lock,
        carries: [...STEERED, ...(scooter ? ["stem-lower"] : [])],
        rides: null,
      },
      {
        id: "frontSpin",
        kind: "knob",
        at: { part: null, offset: { y: frontRadius, z: axle }, ...AXLE },
        travel: 360,
        carries: ["wheel-front"],
        rides: "steering",
      },
      {
        id: "rearSpin",
        kind: "knob",
        at: { part: null, offset: { y: rearRadius, z: rearAxle }, ...AXLE },
        travel: 360,
        carries: ["wheel-rear"],
        rides: null,
      },
      ...(scooter
        ? [
            {
              id: "floorboard" as const,
              kind: "pedal" as const,
              at: { part: "floorboard", align: { y: "max" as const } },
              width: boardWidth,
              depth: boardDepth,
              carries: [],
            },
          ]
        : sides.map(({ side, sign }) => ({
            id: `${side}Footrest` as const,
            kind: "pedal" as const,
            at: {
              part: `peg-${side}`,
              offset: { x: sign * 0.025, y: peg },
              ...UPRIGHT,
            },
            width: difference(pegLength, 0.05),
            depth: 0.03,
            carries: [],
          }))),
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth: seatDepth,
        width: seatWidth,
        // A scooter is sat on with the legs ahead on its floorboard.
        astride: !scooter,
        footrests: scooter
          ? { left: "leftFloorboard", right: "rightFloorboard" }
          : { left: "leftFootrest", right: "rightFootrest" },
      },
      ...(scooter ? [] : sides.map(({ side, sign, end }) => ({
        id: `${side}Flank` as const,
        kind: "surface" as const,
        at: {
          part: "seat",
          align: { x: end },
          facing: {
            out: { x: sign, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
      }))),
      ...sides.map(({ side, sign, end }) => ({
        id: `${side}Grip` as const,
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
      ...(scooter
        ? sides.map(({ side, sign }) => ({
            id: `${side}Floorboard` as const,
            kind: "surface" as const,
            at: {
              part: "floorboard",
              align: { y: "max" as const },
              offset: { x: sign * 0.1 },
            },
          }))
        : []),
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
