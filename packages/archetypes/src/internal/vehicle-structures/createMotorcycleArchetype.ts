import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "./AXLE";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { MOTORCYCLE_BUILD } from "./MOTORCYCLE_BUILD";
import { MOTORCYCLE_COLORS } from "./MOTORCYCLE_COLORS";
import { MOTORCYCLE_FEET } from "./MOTORCYCLE_FEET";
import { MOTORCYCLE_MODELS } from "./MOTORCYCLE_MODELS";
import { MOTORCYCLE_REFERENCE } from "./MOTORCYCLE_REFERENCE";
import { MOTORCYCLE_RIMS } from "./MOTORCYCLE_RIMS";
import { MOTORCYCLE_UNITS } from "./MOTORCYCLE_UNITS";
import { UPRIGHT } from "./UPRIGHT";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";
import { declareMotorcycleLamps } from "./declareMotorcycleLamps";
import { declareSpokedWheel } from "./declareSpokedWheel";
import { declareVehicleLamps } from "./declareVehicleLamps";

type Dimension = AutoMovieArchetypeMotorcycle.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
type Bar = Bind<IBarRow>;
type Box = Bind<IBoxRow>;
type Anchor = Bind<IAutoMovieModelAnchor>;
type WheelParts = ReturnType<typeof declareSpokedWheel<Dimension>>;

const LENGTH = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Positive rider contact and frame dimensions.",
} as const;

/** A turn that stops short of a quarter turn, as a lock, a lean and a rake do. */
const TURN = {
  required: true,
  minimum: 0,
  maximum: 90,
  open: "both",
  unit: "degrees",
  source: "A turn from the straight or upright machine.",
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
    rimDiameter: "The rear tyre seats on a rim.",
    frontRimDiameter: "The front tyre seats on a rim.",
  }),
  rake: TURN,
} as const;

/** The sizes that a machine has with pegs alone, and with a floorboard alone. */
const FOOTED = {
  pegs: {
    limits: {
      pegRadius: LENGTH,
      pegAhead: LENGTH,
      pegLength: LENGTH,
      headTube: LENGTH,
    },
  },
  board: {
    limits: {
      boardWidth: LENGTH,
      boardThickness: LENGTH,
      shieldThickness: LENGTH,
      shieldGap: LENGTH,
      pedestal: LENGTH,
    },
  },
} as const;

/** The parts that turn with the handlebar beside the front wheel. */
const STEERED = [
  "front-axle",
  "fork-left",
  "fork-right",
  "yoke",
  "yoke-stem",
  "stem",
  "riser",
  "handlebar",
] as const;

/** Declare the selected vehicle and its rider contacts. */
export function createMotorcycleArchetype(
  params: AutoMovieArchetypeMotorcycle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMotorcycle.Affordance,
  AutoMovieArchetypeMotorcycle.Dimension
> {
  const {
    kind,
    id,
    location,
    model,
    name = kind,
    feet = MOTORCYCLE_FEET[kind],
    ...stated
  } = params;
  const board: boolean = feet === "board";
  const colors = { ...MOTORCYCLE_COLORS, ...params.colors };
  const build = { ...MOTORCYCLE_BUILD, ...params.build };
  const steel = { color: colors.steel, density: MATERIAL_DENSITIES.steel };
  const alloy = { color: colors.alloy, density: MATERIAL_DENSITIES.aluminium };
  const painted = { color: colors.paint, density: MATERIAL_DENSITIES.steel };
  // A read machine's tyre marking gives its rims; a specimen's have an estimated size.
  const rims = {
    limits: SPECIMEN,
    fixed: {
      rimDiameter: stated.rimDiameter ?? MOTORCYCLE_RIMS[kind],
      frontRimDiameter: stated.frontRimDiameter ?? MOTORCYCLE_RIMS[kind],
    },
  };
  const draw: IAutoMovieModelDraw<Dimension> = withReference<Dimension>({
    family: "motorcycle",
    units: MOTORCYCLE_UNITS,
    seed,
    fixed: stated,
    limits: {
      gripDiameter: LENGTH, footrestHeight: LENGTH,
      seatWidth: LENGTH, seatDepth: LENGTH, forkRise: LENGTH, forkBack: LENGTH,
      bodyWidth: LENGTH, tyreGap: LENGTH, seatBack: LENGTH, steeringLock: TURN, lean: TURN,
    },
    constraints: [
      {
        terms: { bodyWidth: 0.5, tyreWidth: -0.5, tyreGap: -1, forkTube: -0.5 },
        minimum: 0,
        reason: "The swingarm passes beside the rear tyre and meets the body.",
      },
      {
        terms: { seatHeight: 1, groundClearance: -1, seatThickness: -1 },
        minimum: 0,
        reason: "The body stands between the ground clearance and the seat.",
      },
      {
        terms: { wheelDiameter: 1, rimDiameter: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The rear tyre stands out over its rim.",
      },
      {
        terms: { frontWheelDiameter: 1, frontRimDiameter: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The front tyre stands out over its rim.",
      },
      {
        terms: { rimDiameter: 0.5, rimDepth: -1, hubDiameter: -0.5 },
        minimum: 0,
        open: "minimum",
        reason: "The rear wheel's spokes reach from its hub to its rim.",
      },
      {
        terms: { frontRimDiameter: 0.5, rimDepth: -1, hubDiameter: -0.5 },
        minimum: 0,
        open: "minimum",
        reason: "The front wheel's spokes reach from its hub to its rim.",
      },
      {
        terms: { hubDiameter: 1, axleDiameter: -1 },
        minimum: 0,
        open: "minimum",
        reason: "A wheel's hub goes round its axle.",
      },
      {
        terms: { frameTube: 1, axleDiameter: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The steering stem turns inside the head tube.",
      },
      {
        terms: { width: 1, gripLength: -2 },
        minimum: 0,
        reason: "The handlebar is long enough for both hands.",
      },
      ...(board
        ? [
            {
              terms: { footrestHeight: 1, groundClearance: -1, boardThickness: -1 },
              minimum: 0,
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
      feet: { value: feet, options: FOOTED },
      kind: {
        value: kind,
        options: {
          motorcycle: {
            choices: { model: { value: model, options: {
              cb500Hornet: { figures: MOTORCYCLE_MODELS.motorcycle.cb500Hornet },
              mt07: { figures: MOTORCYCLE_MODELS.motorcycle.mt07 },
              specimen: rims,
            } } },
          },
          scooter: {
            choices: { model: { value: model, options: {
              pcx125: { figures: MOTORCYCLE_MODELS.scooter.pcx125 },
              specimen: rims,
            } } },
          },
        },
      },
    },
  }, { ...MOTORCYCLE_REFERENCE.both, ...MOTORCYCLE_REFERENCE[feet] });
  const seatThickness = quantity<Dimension>("seatThickness");
  const boardThickness = quantity<Dimension>("boardThickness");
  const stay = scaled(0.5, quantity<Dimension>("forkTube"));
  const tube = scaled(0.5, quantity<Dimension>("frameTube"));
  const spindle = scaled(0.5, quantity<Dimension>("axleDiameter"));
  const stemShown = quantity<Dimension>("stemShown");
  const gripLength = quantity<Dimension>("gripLength");
  const wheelbase = { dimension: "wheelbase" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const peg = { dimension: "pegRadius" } as const;
  const rearRadius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "wheelDiameter" },
  } as const;
  const seatStation = scaled(-1, { dimension: "seatBack" } as const);
  const tyreGap = { dimension: "tyreGap" } as const;
  const bodyWidth = { dimension: "bodyWidth" } as const;
  const boardWidth = { dimension: "boardWidth" } as const;
  const shieldThickness = { dimension: "shieldThickness" } as const;
  const pegLength = { dimension: "pegLength" } as const;
  const lock = { dimension: "steeringLock" } as const;
  // The body ends the stated gap off either tyre. A floorboard and its shield
  // take the span between the seat's pedestal and the front tyre.
  const frontRadius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "frontWheelDiameter" },
  } as const;
  const axle = { operator: "*", left: 0.5, right: wheelbase } as const;
  const rearAxle = { operator: "*", left: -0.5, right: wheelbase } as const;
  const footrestHeight = { dimension: "footrestHeight" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const seatWidth = { dimension: "seatWidth" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const rear = {
    operator: "+",
    left: rearAxle,
    right: { operator: "+", left: rearRadius, right: tyreGap },
  } as const;
  const frontLimit = {
    operator: "-",
    left: axle,
    right: { operator: "+", left: frontRadius, right: tyreGap },
  } as const;
  const front: Bind<number> = board
    ? sum(seatStation, { dimension: "pedestal" } as const)
    : frontLimit;
  const boardDepth = difference(difference(frontLimit, front), shieldThickness);
  const under = { dimension: "groundClearance" } as const;
  const handle = {
    operator: "+",
    left: seatHeight,
    right: { dimension: "forkRise" },
  } as const;
  const reach = {
    operator: "-",
    left: axle,
    right: { dimension: "forkBack" },
  } as const;
  const halfbar = {
    operator: "*",
    left: 0.5,
    right: { dimension: "width" },
  } as const;
  const pegHeight = {
    operator: "-",
    left: footrestHeight,
    right: peg,
  } as const;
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
  const bridge: Anchor = {
    part: null,
    offset: { y: handle, z: reach },
    turn: raked,
  };
  // A place on the axis, so far along it from that plane.
  const steerer = (along: Bind<number>): Anchor => ({
    part: null,
    cast: { from: ground, stop: { plane: bridge } },
    offset: { y: along },
  });
  // The fork's legs run up to the handlebar's plane; ahead of a shield they end
  // over the tyre, from where one stem goes on.
  const crown: Anchor = board
    ? {
        part: "front-axle",
        axes: "model",
        turn: raked,
        reach: { y: sum(sum(frontRadius, tyreGap), stay) },
      }
    : bridge;
  // Where the axis comes free of a front shield.
  const throat: Anchor = {
    part: null,
    cast: {
      from: ground,
      stop: {
        plane: {
          part: null,
          offset: { z: sum(frontLimit, quantity<Dimension>("shieldGap")) },
          turn: { x: 90 },
        },
      },
    },
  };
  const shieldStation = difference(frontLimit, scaled(0.5, shieldThickness));
  const boardUnder = difference(footrestHeight, boardThickness);
  // How far a leg's middle stands to the side of its tyre's.
  const beside = (end: "front" | "rear"): Bind<number> =>
    sum(
      scaled(
        0.5,
        { dimension: end === "front" ? "frontTyreWidth" : "tyreWidth" } as const,
      ),
      sum(tyreGap, stay),
    );
  // Tyres on their rims, whose hubs stand between the legs, as wide as the tyre.
  const [frontWheel, rearWheel] = (
    [
      ["wheel-front", frontRadius, axle, "frontTyreWidth", "frontRimDiameter"],
      ["wheel-rear", rearRadius, rearAxle, "tyreWidth", "rimDiameter"],
    ] as const
  ).map(([wheel, radius, z, across, rim]) =>
    declareSpokedWheel<Dimension>({
      id: wheel,
      at: { part: null, offset: { y: radius, z }, ...AXLE },
      radius,
      build: {
        width: quantity(across),
        tyre: difference(radius, scaled(0.5, quantity<Dimension>(rim))),
        rim: quantity("rimDepth"),
        hub: scaled(0.5, quantity<Dimension>("hubDiameter")),
        hubLength: quantity(across),
        axle: spindle,
        spoke: scaled(0.5, quantity<Dimension>("spokeDiameter")),
        spokes: params.spokes ?? 10,
      },
      finish: {
        tyre: { color: colors.tyres, surface: "rubber", density: MATERIAL_DENSITIES.rubber },
        rim: alloy,
        spoke: alloy,
      },
    }),
  ) as [WheelParts, WheelParts];

  // The front axle's place, the handlebar's height and station and half-width,
  // and the pegs' height and station.
  const bars: Bar[] = [
    // Two legs straddle the tyre. Each end seats on a transverse axle.
    ...(["front", "rear"] as const).flatMap((end): Bar[] => [
      {
        id: `${end}-axle`,
        radius: spindle,
        from: {
          part: `wheel-${end}`,
          axes: "model",
          offset: { x: scaled(-1, sum(beside(end), stay)) },
        },
        to: { part: `wheel-${end}`, axes: "model", offset: { x: sum(beside(end), stay) } },
        ...alloy,
      },
      ...sides.map(({ side, sign }): Bar => {
        const x = scaled(sign, beside(end));
        const from: Anchor = { part: `${end}-axle`, axes: "model", offset: { x } };
        return {
          id: `${end === "front" ? "fork" : "swingarm"}-${side}`,
          radius: stay,
          from,
          to: end === "front"
            ? { part: null, cast: { from: { ...from, turn: raked }, stop: { plane: crown } } }
            : { part: "body", align: { z: "min" }, offset: { x } },
          ...alloy,
        };
      }),
    ]),
    {
      id: "yoke",
      radius: stay,
      from: { part: "fork-right", align: { y: "max" } },
      to: { part: "fork-left", align: { y: "max" } },
      ...steel,
    },
    {
      // From the yoke back to the steering axis.
      id: "yoke-stem",
      radius: spindle,
      from: { part: "yoke" },
      to: board
        ? { part: null, cast: { from: ground, stop: { plane: crown } }, offset: { y: stay } }
        : steerer(scaled(-0.5, stemShown)),
      ...steel,
    },
    {
      // Turns inside the head tube, half of which it runs through.
      id: "stem",
      radius: spindle,
      from: { part: "head-tube" },
      to: steerer(0),
      ...steel,
    },
    {
      // From the steering axis forward to the handlebar.
      id: "riser",
      radius: spindle,
      from: steerer(scaled(-0.5, stemShown)),
      to: { part: "handlebar" },
      ...steel,
    },
    {
      // Fixed to the frame, round the stem it lets turn.
      id: "head-tube",
      radius: tube,
      from: board
        ? throat
        : steerer(scaled(-1, sum(stemShown, quantity<Dimension>("headTube")))),
      to: steerer(scaled(-1, stemShown)),
      ...painted,
    },
    {
      // Without a shield it is rooted in the body, its own radius below the top and
      // behind the front.
      id: "neck",
      radius: tube,
      from: board
        ? { part: "shield", align: { y: "max" } }
        : {
            part: "body",
            align: { y: "max", z: "max" },
            offset: { y: scaled(-1, tube), z: scaled(-1, tube) },
          },
      to: board ? { part: "head-tube" } : { part: "head-tube", align: { y: "min" } },
      ...painted,
    },
    ...(board
      ? [
          {
            // From the fork's crown up into the head tube, to meet the stem there.
            id: "stem-lower",
            radius: spindle,
            from: { part: null, cast: { from: ground, stop: { plane: crown } } },
            to: { part: "head-tube" },
            ...steel,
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
            color: colors.paint,
            density: MATERIAL_DENSITIES.abs,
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
      ...steel,
    },
    ...(board
      ? []
      : sides.map(
          ({ side, sign }): Bar => ({
            id: `peg-${side}`,
            radius: peg,
            from: {
              part: null,
              offset: { x: scaled(scaled<never>(0.5, sign), bodyWidth), y: pegHeight, z: pegStation },
            },
            to: {
              part: null,
              offset: {
                x: scaled(sign, sum(scaled(0.5, bodyWidth), pegLength)),
                y: pegHeight,
                z: pegStation,
              },
            },
            ...steel,
          }),
        )),
  ];
  const boxes: Box[] = [
    {
      id: "seat",
      size: [seatWidth, seatThickness, seatDepth],
      on: { part: null, offset: { y: seatHeight, z: seatStation } },
      by: { y: "max" },
      color: colors.seat,
      density: MATERIAL_DENSITIES.foamRubber,
    },
    {
      id: "body",
      size: [
        bodyWidth,
        difference(difference(seatHeight, under), seatThickness),
        difference(front, rear),
      ],
      on: { part: null, offset: { y: under, z: rear } },
      by: { y: "min", z: "min" },
      color: colors.paint,
      density: build.bodyDensity,
    },
    ...(board
      ? ([
          {
            id: "floorboard",
            size: [boardWidth, boardThickness, boardDepth],
            on: {
              part: null,
              offset: { y: footrestHeight, z: front },
            },
            by: { y: "max", z: "min" },
            color: colors.floorboard,
            density: MATERIAL_DENSITIES.abs,
          },
        ] satisfies Box[])
      : []),
  ];
  const lamps = declareMotorcycleLamps(board, colors.lampShell, build.lamps);
  const lit = declareVehicleLamps(["headlamp"], build.lamps);
  const placed = declareBoxes<Dimension>([...boxes, ...lamps.boxes]);
  return {
    id: id ?? "motorcycle",
    type: "model",
    location,
    name,
    draw,
    materials: lit.materials,
    rig: {
      channels: lit.channels,
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
        ["indicatorLeft", "indicatorRight"],
        ...(board
          ? [["leftFloorboard", "rightFloorboard"]] as const
          : [["leftFootrest", "rightFootrest"], ["leftFlank", "rightFlank"]] as const),
      ], "x", [{ of: "steering" }]),
    },
    lights: lit.lights,
    outputs: lit.outputs,
    parts: [
      ...frontWheel.parts,
      ...rearWheel.parts,
      ...declareBars<Dimension>(bars),
      ...placed.parts,
    ],
    // Tubes meet in their axes: the fork's in its yoke, the stem in the head tube and the
    // neck in the body.
    fits: [
      ...frontWheel.fits,
      ...rearWheel.fits,
      { parts: [...STEERED, ...(board ? ["stem-lower"] : [])], depth: stay },
      { parts: ["riser", "handlebar"], depth: scaled(0.5, gripDiameter) },
      { parts: ["rear-axle", "swingarm-left", "swingarm-right", "body"], depth: stay },
      {
        parts: ["head-tube", "stem", "riser", "neck", ...(board ? ["stem-lower", "shield"] : ["yoke-stem", "body"])],
        depth: tube,
      },
    ],
    connections: [
      ...frontWheel.connections,
      ...rearWheel.connections,
      ...placed.connections,
    ],
    repeats: [...frontWheel.repeats, ...rearWheel.repeats],
    joints: touching([
      {
        id: "steering",
        kind: "hinge",
        at: steerer(0),
        travel: lock,
        reverse: lock,
        carries: [...STEERED, ...(board ? ["stem-lower"] : []), ...lamps.steered],
        rides: null,
      },
      {
        id: "frontSpin",
        kind: "hinge",
        at: { part: null, offset: { y: frontRadius, z: axle }, ...AXLE },
        travel: 360,
        rollingRadius: frontRadius,
        carries: frontWheel.moving,
        rides: "steering",
      },
      {
        id: "rearSpin",
        kind: "hinge",
        at: { part: null, offset: { y: rearRadius, z: rearAxle }, ...AXLE },
        travel: 360,
        rollingRadius: rearRadius,
        carries: rearWheel.moving,
        rides: null,
      },
    ]),
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth: seatDepth,
        width: seatWidth,
      }),
      ...(board
        ? [
            {
              id: "floorboard" as const,
              at: { part: "floorboard", align: { y: "max" as const } },
              width: boardWidth,
              depth: boardDepth,
            },
          ]
        : sides.map(({ side, sign }) => ({
            id: `${side}Footrest` as const,
            at: {
              part: `peg-${side}`,
              offset: { x: scaled<never>(sign, build.footrest.clear), y: peg },
              ...UPRIGHT,
            },
            width: difference(pegLength, scaled<never>(2, build.footrest.clear)),
            depth: build.footrest.depth,
          }))),
      ...(board ? [] : sides.map(({ side, sign, end }) => ({
        id: `${side}Flank` as const,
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
        symmetry: "round" as const,
        at: {
          part: "handlebar",
          align: { y: end },
          offset: { x: scaled(scaled<never>(-0.5, sign), gripLength) },
          ...UPRIGHT,
        },
        aperture: gripDiameter,
        length: gripLength,
      })),
      ...(board
        ? sides.map(({ side, sign }) => ({
            id: `${side}Floorboard` as const,
            at: {
              part: "floorboard",
              align: { y: "max" as const },
              // Each sole in the middle of its half of the board.
              offset: { x: scaled({ operator: "/" as const, left: sign, right: 4 }, boardWidth) },
            },
          }))
        : []),
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
      ground: "asphalt",
    },
  };
}
