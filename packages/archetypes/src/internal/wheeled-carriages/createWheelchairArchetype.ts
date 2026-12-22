import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelJoint,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { AXLE } from "../vehicle-structures/AXLE";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { WHEELCHAIR_VEHICLE } from "./WHEELCHAIR_VEHICLE";
import { WHEELCHAIR_RECIPE_MODELS } from "./WHEELCHAIR_RECIPE_MODELS";
import { WHEELCHAIR_RECIPE_PLATE } from "./WHEELCHAIR_RECIPE_PLATE";
import { WHEELCHAIR_RECIPE_RIM } from "./WHEELCHAIR_RECIPE_RIM";
import { WHEELCHAIR_RECIPE_SEAT_PLANE } from "./WHEELCHAIR_RECIPE_SEAT_PLANE";
import { WHEELCHAIR_RECIPE_UNITS } from "./WHEELCHAIR_RECIPE_UNITS";
import { rangesWheelchairRecipe } from "./rangesWheelchairRecipe";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

const FRAME = "#55595f";
const CLOTH = "#2f3a48";
const TYRE = "#22262b";

/** A chair on two rear wheels and two casters, with rims when self-propelled. */
export function createWheelchairArchetype(
  params: AutoMovieArchetypeWheelchair.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWheelchair.Affordance,
  AutoMovieArchetypeWheelchair.Dimension
> {
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "wheelchair",
    units: WHEELCHAIR_RECIPE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "selfPropelled",
        options: {
          selfPropelled: modelsOf("selfPropelled", params.model),
          transport: modelsOf("transport", params.model),
        },
      },
    },
  };
  const seatWidth = { dimension: "seatWidth" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const backHeight = { dimension: "backHeight" } as const;
  const backAngle = { dimension: "backAngle" } as const;
  const armHeight = { dimension: "armHeight" } as const;
  const footDrop = { dimension: "footDrop" } as const;
  const wheelDiameter = { dimension: "wheelDiameter" } as const;
  const casterDiameter = { dimension: "casterDiameter" } as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const selfPropelled = params.kind !== "transport";
  const wheel = { operator: "/", left: wheelDiameter, right: 2 } as const;
  const caster = { operator: "/", left: casterDiameter, right: 2 } as const;
  const arm = { operator: "+", left: seatHeight, right: armHeight } as const;
  const plate = { operator: "-", left: seatHeight, right: footDrop } as const;
  const halfSeat = { operator: "/", left: seatWidth, right: 2 } as const;
  const footplateZ = { operator: "-", left: length, right: wheel } as const;
  const across = (sign: number, inset: number): Bind<number> => ({
    operator: "-",
    left: { operator: "*", left: sign / 2, right: width },
    right: sign * inset,
  });
  // The sheet gives the seat's depth level and the back's height along its
  // slope. The seat's centre line leaves its front edge rearward, a tilt below
  // level, to the plane through the rear wheels' axle; its lower face lies half
  // its thickness under that line.
  const front: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: { y: seatHeight, z: seatDepth },
    turn: { x: -WHEELCHAIR_RECIPE_SEAT_PLANE },
    reach: { y: -0.015 },
  };
  const rear: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: seatHeight, z: seatDepth },
        turn: { x: -(90 + WHEELCHAIR_RECIPE_SEAT_PLANE) },
      },
      stop: { plane: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } } },
    },
    axes: "model",
    turn: { x: -WHEELCHAIR_RECIPE_SEAT_PLANE },
    reach: { y: -0.015 },
  };
  const sides = [
    { side: "left", sign: 1, x: halfSeat, outer: "max", inner: "min" },
    {
      side: "right",
      sign: -1,
      x: { operator: "*", left: -1, right: halfSeat },
      outer: "min",
      inner: "max",
    },
  ] as const;

  const boxes: Bind<IBoxRow>[] = [
    {
      id: "back",
      size: [seatWidth, backHeight, 0.03],
      on: {
        part: "seat",
        align: { z: "min" },
        axes: "model",
        turn: { x: { operator: "*", left: -1, right: backAngle } },
      },
      by: { y: "min" },
      color: CLOTH,
    },
    ...sides.flatMap(({ side, inner }): Bind<IBoxRow>[] => [
      {
        id: `footplate-${side}`,
        size: [halfSeat, 0.01, WHEELCHAIR_RECIPE_PLATE],
        on: {
          part: null,
          offset: {
            x: 0,
            y: plate,
            z: footplateZ,
          },
        },
        by: { x: inner, z: "max" },
        color: TYRE,
      },
      {
        id: `spoke-${side}`,
        size: [0.006, { operator: "*", left: 1.8, right: wheel }, 0.02],
        on: { part: `wheel-${side}`, axes: "model" },
        color: FRAME,
      },
    ]),
  ];
  const bars: Bind<IBarRow>[] = sides.flatMap(
    ({ side, sign, x, outer }): Bind<IBarRow>[] => [
      {
        id: `frame-${side}`,
        radius: 0.012,
        from: { part: null, offset: { x, y: casterDiameter } },
        // Up the back's slope to the stated height, at the frame's side.
        to: {
          part: null,
          cast: {
            from: { part: "back", align: { y: "min" } },
            stop: {
              plane: {
                part: null,
                offset: { y: { operator: "-", left: height, right: 0.014 } },
              },
            },
          },
          axes: "model",
          offset: { x },
        },
        color: FRAME,
      },
      {
        id: `handle-${side}`,
        radius: 0.014,
        from: { part: `frame-${side}`, align: { y: "max" } },
        to: {
          part: `frame-${side}`,
          align: { y: "max" },
          axes: "model",
          offset: { z: -0.12 },
        },
        color: TYRE,
      },
      {
        id: `arm-${side}`,
        radius: 0.015,
        from: { part: null, offset: { x, y: arm } },
        to: { part: null, offset: { x, y: arm, z: seatDepth } },
        color: FRAME,
      },
      {
        id: `hanger-${side}`,
        radius: 0.01,
        from: { part: null, offset: { x, y: seatHeight, z: seatDepth } },
        to: { part: `footplate-${side}`, align: { x: outer } },
        color: FRAME,
      },
      {
        id: `wheel-${side}`,
        radius: wheel,
        from: {
          part: null,
          offset: { x: across(sign, 0.03), y: wheel },
        },
        to: { part: null, offset: { x: across(sign, 0), y: wheel } },
        color: TYRE,
        surface: "rubber",
      },
      {
        id: `caster-${side}`,
        radius: caster,
        from: {
          part: null,
          offset: {
            x: { operator: "-", left: x, right: 0.015 },
            y: caster,
            z: seatDepth,
          },
        },
        to: {
          part: null,
          offset: {
            x: { operator: "+", left: x, right: 0.015 },
            y: caster,
            z: seatDepth,
          },
        },
        color: TYRE,
        surface: "rubber",
      },
      {
        id: `fork-${side}`,
        radius: 0.01,
        from: { part: `caster-${side}` },
        to: { part: null, offset: { x, y: seatHeight, z: seatDepth } },
        color: FRAME,
      },
    ],
  );
  // A wheel lock stands ahead of each rear wheel on a bracket off the frame.
  const lockY = { operator: "*", left: 0.75, right: wheelDiameter } as const;
  const lockTop: Bind<number> = { operator: "+", left: lockY, right: 0.1 };
  const locks = params.wheelLocks === true ? sides : [];
  bars.push(
    ...locks.flatMap(({ side, sign, x }): Bind<IBarRow>[] => [
      {
        id: `lock-bracket-${side}`,
        radius: 0.008,
        from: { part: null, offset: { x, y: lockY } },
        to: { part: null, offset: { x: across(sign, 0.045), y: lockY, z: wheel } },
        color: FRAME,
      },
      {
        id: `lock-lever-${side}`,
        radius: 0.012,
        from: {
          part: null,
          offset: { x: across(sign, 0.045), y: lockY, z: wheel },
        },
        to: {
          part: null,
          offset: { x: across(sign, 0.045), y: lockTop, z: wheel },
        },
        color: TYRE,
      },
    ]),
  );
  const { parts, connections } = declareBoxes<Dimension>(boxes);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wheelchair",
    name: selfPropelled ? "wheelchair" : "transport wheelchair",
    draw,
    runningGear: WHEELCHAIR_VEHICLE,
    parts: [
      ...parts,
      {
        id: "seat",
        color: CLOTH,
        shape: {
          type: "plate",
          width: seatWidth,
          thickness: 0.03,
          from: rear,
          to: front,
          lies: "above",
        },
      },
      ...declareBars<Dimension>(bars),
    ],
    connections,
    joints: sides.flatMap(
      ({
        side,
        sign,
      }): Bind<IAutoMovieModelJoint<AutoMovieArchetypeWheelchair.Affordance>>[] => [
        ...(params.wheelLocks === true
          ? [
              {
                id: `${side}WheelLock` as const,
                kind: "hinge" as const,
                at: {
                  part: `lock-lever-${side}`,
                  align: { y: "min" as const },
                  axes: "model" as const,
                  facing: {
                    out: { x: 1, y: 0, z: 0 },
                    along: { x: 0, y: 1, z: 0 },
                  },
                },
                travel: 30,
                carries: [`lock-lever-${side}`],
                rides: null,
              },
            ]
          : []),
        // Each footplate and its hanger swing out about the hanger's top.
        ...(params.swingAwayFootplates === true
          ? [
              {
                id: `footplateHinge${side === "left" ? "Left" : "Right"}` as const,
                kind: "hinge" as const,
                at: {
                  part: null,
                  offset: {
                    x: { operator: "*" as const, left: sign, right: halfSeat },
                    y: seatHeight,
                    z: seatDepth,
                  },
                  facing: {
                    out: { x: 0, y: sign, z: 0 },
                    along: { x: 0, y: 0, z: 1 },
                  },
                },
                travel: 90,
                carries: [`hanger-${side}`, `footplate-${side}`],
                rides: null,
              },
            ]
          : []),
        // A removable armrest lifts straight up off its mounts.
        ...(params.removableArmrests === true
          ? [
              {
                id: `${side}ArmRelease` as const,
                kind: "slider" as const,
                at: {
                  part: `arm-${side}`,
                  axes: "model" as const,
                  facing: {
                    out: { x: sign, y: 0, z: 0 },
                    along: { x: 0, y: 1, z: 0 },
                  },
                },
                travel: 0.15,
                carries: [`arm-${side}`],
                rides: null,
              },
            ]
          : []),
        {
          id: `${side}Footplate`,
          kind: "pedal",
          at: { part: `footplate-${side}`, align: { y: "max" } },
          carries: [],
          width: halfSeat,
        },
        {
          id: `${side}Spin`,
          kind: "knob",
          at: { part: `wheel-${side}`, ...AXLE },
          carries: [`wheel-${side}`, `spoke-${side}`],
          rides: null,
          travel: 360,
        },
        ...(selfPropelled
          ? [
              {
                id: `${side}Rim` as const,
                kind: "wheel" as const,
                at: {
                  part: `wheel-${side}`,
                  axes: "model" as const,
                  offset: { x: sign * 0.02 },
                  facing: {
                    out: { x: -sign, y: 0, z: 0 },
                    along: { x: 0, y: 0, z: 1 },
                  },
                },
                carries: [],
                grip: "power" as const,
                radius: WHEELCHAIR_RECIPE_RIM / 2,
              },
            ]
          : []),
      ],
    ),
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: null, offset: { y: seatHeight, z: seatDepth } },
        materialPart: "seat",
        depth: seatDepth,
        width: seatWidth,
        back: backHeight,
        footrests: { left: "leftFootplate", right: "rightFootplate" },
      },
      ...sides.map(({ side, sign }) => ({
        id: `${side}Handle` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `handle-${side}`,
          align: { y: "min" as const },
          axes: "model" as const,
          offset: { y: 0.014 },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: sign, y: 0, z: 0 },
          },
        },
        grip: "power" as const,
      })),
      ...sides.map(({ side }) => ({
        id: `${side}Arm` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: `arm-${side}`,
          axes: "model" as const,
          offset: { y: 0.015 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        length: seatDepth,
      })),
      ...locks.map(({ side }) => ({
        id: `${side}WheelLockGrip` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: { part: `lock-lever-${side}`, align: { y: "max" as const } },
        rides: `${side}WheelLock` as const,
        grip: "power" as const,
        aperture: 0.024,
        length: 0.05,
      })),
    ],
    physics: {
      mass: mass,
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
    },
  };
}

/** The sheet's rows of one kind, each with the ranges it states. */
function modelsOf(
  kind: AutoMovieArchetypeWheelchair.Kind,
  value: AutoMovieArchetypeWheelchair.Model | undefined,
): IAutoMovieModelOption<AutoMovieArchetypeWheelchair.Dimension> {
  return {
    choices: {
      model: {
        value,
        options: Object.fromEntries(
          Object.entries(WHEELCHAIR_RECIPE_MODELS[kind]).map(
            ([model, figures]) => [
              model,
              {
                figures,
                bands: rangesWheelchairRecipe(
                  kind,
                  model,
                ),
              },
            ],
          ),
        ),
      },
    },
  };
}
