import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDraw,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFragment,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { scaled } from "../authored-measures/scaled";
import { FURNITURE_BOARD } from "../furniture-geometry/FURNITURE_BOARD";
import { FURNITURE_FOOT } from "../furniture-geometry/FURNITURE_FOOT";
import { FURNITURE_LIP } from "../furniture-geometry/FURNITURE_LIP";
import { furnitureOptions } from "../furniture-geometry/furnitureOptions";
import { CREATE_SEAT_UNITS } from "./CREATE_SEAT_UNITS";
import { SEAT_BANDS } from "./SEAT_BANDS";
import { addSeatArticulations } from "./addSeatArticulations";
import { addSeatLifts } from "./addSeatLifts";

type Kind = AutoMovieArchetypeSeat.Kind;
type Dimension = AutoMovieArchetypeSeat.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Site = Node<IAutoMovieModelSite<AutoMovieArchetypeSeat.Affordance>>;

const OPTIONS = furnitureOptions(SEAT_BANDS);

/** The readable name of each kind. */
const NAMES: Readonly<Record<Kind, string>> = {
  dining: "dining chair",
  office: "office chair",
  armchair: "armchair",
  stool: "stool",
  barStool: "bar stool",
  bench: "bench",
  backlessBench: "backless bench",
  sofa: "sofa",
};

/** Thickness of the seat slab, metres: picture only. */
const SLAB: number = 0.04;

/** Thickness of a back panel, metres: also the width a hand grips along its top. */
const PANEL: number = 0.03;

/** Radius of a leg, metres: picture only. */
const LEG: number = 0.02;

/** Radius of a bar stool's footrest bar, metres: authored. */
const FOOTREST: number = 0.012;

/** The kinds whose one contact seats several side by side. */
const SHARED: ReadonlySet<Kind> = new Set<Kind>([
  "bench",
  "backlessBench",
  "sofa",
]);

/** Width of an armrest pad, metres: the 50 mm minimum of EN 1335-1:2020 Table 2. */
const ARM: number = 0.05;

/**
 * Reach of an office chair's five-star base from its column, metres: inside the
 * 415 mm underframe limit of EN 1335-1:2020 Table 2.
 */
const BASE_RADIUS: number = 0.3;

/** Height of a spoke's end over the floor, metres: picture only. */
const SPOKE_END: number = 0.04;

/** Radius and half width of a caster under each spoke's end, metres: authored. */
const CASTER = { radius: 0.025, half: 0.012 } as const;

const WOOD: string = "#a9825a";
const CLOTH: string = "#6f7f93";
const METAL: string = "#5b5f66";

/** Each leg and the signs of its corner across and along the seat. */
const LEGS = [
  ["leg-front-left", 1, 1],
  ["leg-front-right", -1, 1],
  ["leg-back-left", 1, -1],
  ["leg-back-right", -1, -1],
] as const;

/** The boards under a raised sofa's front and rear and their end of the plinth. */
const BOARDS = [
  ["board-front", "max"],
  ["board-rear", "min"],
] as const;

/** Each armrest, its side and the edges of the seat and of the arm that meet. */
const ARMS = [
  ["left", 1, "max", "min"],
  ["right", -1, "min", "max"],
] as const;

/** A chair, stool, bench or sofa with its measured contacts. */
export function createSeat(
  params: AutoMovieArchetypeSeat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  Dimension
> {
  const places: number =
    params.places ?? (SHARED.has(params.kind) ? 2 : 1);
  return addSeatLifts(
    addSeatArticulations(
      declareSeat(drawSeat(params, places, seed), params, places),
      params,
    ),
    params,
    SLAB,
  );
}

function drawSeat(
  params: AutoMovieArchetypeSeat.IParams,
  places: number,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const value: string = String(places);
  const single = (kind: Kind): IAutoMovieModelOption<Dimension> => ({
    ...OPTIONS[kind],
    choices: { places: { value, options: { "1": {} } } },
  });
  const shared = (kind: Kind): IAutoMovieModelOption<Dimension> => ({
    ...OPTIONS[kind],
    choices: {
      places: { value, options: { "1": {}, "2": {}, "3": {}, "4": {} } },
    },
  });
  const {
    seatHeight,
    seatWidth,
    seatDepth,
    armHeight,
    backHeight,
    footrestDrop,
    footHeight,
    mass,
  } = params;
  const sofa = shared("sofa");
  const corner: IAutoMovieModelOption<Dimension>["laws"] = {
    cornerSpan: {
      operator: "min",
      left: { dimension: "seatDepth" },
      right: { dimension: "seatWidth" },
    },
    cornerSide: { type: "inscribed-side", diameter: "cornerSpan", ratio: 1 },
  };
  return {
    family: "seat",
    units: CREATE_SEAT_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      seatHeight,
      seatWidth,
      seatDepth,
      armHeight,
      backHeight,
      footrestDrop,
      footHeight,
      mass,
    },
    ...(footHeight === undefined
      ? {}
      : {
          constraints: [
            {
              terms: { seatHeight: 1, footHeight: -1 },
              minimum: 2 * SLAB + FURNITURE_LIP,
              reason: "The plinth keeps a slab's depth between feet and seat.",
            },
          ],
        }),
    choices: {
      kind: {
        value: params.kind,
        options: {
          dining: single("dining"),
          office: single("office"),
          armchair: { ...single("armchair"), laws: corner },
          stool: single("stool"),
          barStool: single("barStool"),
          bench: shared("bench"),
          backlessBench: shared("backlessBench"),
          sofa: {
            ...sofa,
            limits: { ...sofa.limits, footHeight: FURNITURE_FOOT },
            laws: corner,
          },
        },
      },
    },
  };
}

function declareSeat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSeat.IParams,
  places: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSeat.Affordance, Dimension> {
  const { kind } = params;
  const height = { dimension: "seatHeight" } as const;
  const round = kind === "stool" || kind === "barStool";
  const soft = kind === "sofa" || kind === "armchair";
  const office = kind === "office";
  const width: Value = scaled(places, { dimension: "seatWidth" });
  const depth: Value = round ? width : { dimension: "seatDepth" };
  const back: Value | undefined = round || kind === "backlessBench" ? undefined : { dimension: "backHeight" };
  const arm = { dimension: "armHeight" } as const;
  const arms = office || soft ? ARMS : [];
  const legs = office || kind === "sofa" ? [] : LEGS;
  // A sofa on feet: arms and edge boards hang a lip below the plinth.
  const raised = kind === "sofa" && params.footHeight !== undefined;
  const foot: Value = raised ? { dimension: "footHeight" } : 0;
  const underside: Value = raised
    ? { operator: "+", left: foot, right: FURNITURE_LIP }
    : 0;
  const inset = (value: Value): Value => ({
    operator: "-", left: scaled(0.5, value), right: LEG * (round ? 3 : 1),
  });
  const x = inset(width);
  const z = inset(depth);
  const right: Value = scaled(-1, x);
  const rear: Value = scaled(-1, z);
  const half: Value = scaled(0.5, width);
  const armDepth: Value = scaled(0.7, depth);
  const armBack: Value = scaled(-0.15, depth);
  const drop: Value = scaled(-1, { dimension: "footrestDrop" });
  return {
    type: "model",
    id: params.id ?? "seat",
    location: params.location,
    name: NAMES[kind],
    draw,
    parts: [
      {
        id: "seat",
        shape: round
          ? { type: "cylinder", radius: half, height: SLAB }
          : { type: "box", width, height: SLAB, depth },
        color: soft ? CLOTH : WOOD,
      },
      ...(office ? declareOfficeBase() : []),
      ...(kind === "sofa"
        ? [
            {
              id: "plinth",
              shape: {
                type: "box",
                width,
                height: {
                  operator: "-",
                  left: { operator: "-", left: height, right: SLAB },
                  right: underside,
                },
                depth,
              },
              color: CLOTH,
              // Authored, against the other parts: an upholstered hollow plinth.
              density: 0.4,
            } as const,
          ]
        : []),
      ...(raised ? BOARDS : []).map(
        ([id]): Node<IAutoMovieModelElement> => ({
          id,
          shape: {
            type: "box",
            width,
            height: FURNITURE_LIP,
            depth: FURNITURE_BOARD,
          },
          color: WOOD,
        }),
      ),
      ...(raised ? LEGS : []).map(
        ([id, sx, sz]): Node<IAutoMovieModelElement> => {
          const at = { x: sx === 1 ? x : right, z: sz === 1 ? z : rear };
          return {
            id: `foot-${id}`,
            shape: {
              type: "strut",
              radius: LEG,
              from: { part: null, offset: at },
              to: { part: null, offset: { ...at, y: underside } },
            },
            color: WOOD,
          };
        },
      ),
      ...legs.map(
        ([id, sx, sz]): Node<IAutoMovieModelElement> => ({
          id,
          shape: {
            type: "strut",
            radius: LEG,
            from: { part: null, offset: { x: sx === 1 ? x : right, z: sz === 1 ? z : rear } },
            to: {
              part: "seat",
              align: { y: "min" },
              offset: { x: sx === 1 ? x : right, z: sz === 1 ? z : rear },
            },
          },
          color: WOOD,
        }),
      ),
      ...(kind === "barStool"
        ? [
            {
              id: "footrest",
              shape: {
                type: "strut",
                radius: FOOTREST,
                from: {
                  part: "seat",
                  align: { y: "max" },
                  offset: { x: right, y: drop, z },
                },
                to: {
                  part: "seat",
                  align: { y: "max" },
                  offset: { x, y: drop, z },
                },
              },
              color: METAL,
            } as const,
          ]
        : []),
      ...(back === undefined
        ? []
        : [
            {
              id: "back",
              shape: { type: "box", width, height: back, depth: PANEL },
              color: soft ? CLOTH : WOOD,
            } as const,
          ]),
      ...arms.flatMap(([side, sign, edge]): Node<IAutoMovieModelElement>[] => [
        {
          id: `arm-${side}`,
          shape: {
            type: "box",
            width: ARM,
            height: office
              ? PANEL
              : {
                  operator: "-",
                  left: { operator: "+", left: height, right: arm },
                  right: foot,
                },
            depth: armDepth,
          },
          color: office ? METAL : CLOTH,
          density: office ? 1 : 0.4,
        },
        ...(office
          ? [
              {
                id: `arm-post-${side}`,
                shape: {
                  type: "strut",
                  radius: 0.012,
                  from: {
                    part: "seat",
                    align: { x: edge },
                    offset: { x: -sign * LEG, z: armBack },
                  },
                  to: { part: `arm-${side}`, align: { y: "min" } },
                },
                color: METAL,
              } as const,
            ]
          : []),
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "seat", align: { y: "max" } },
      },
      ...(kind === "sofa"
        ? [
            {
              parent: { part: "seat", align: { y: "min" } },
              child: { part: "plinth", align: { y: "max" } },
            } as const,
          ]
        : []),
      ...(raised ? BOARDS : []).map(
        ([id, end]): Node<IAutoMovieModelConnection> => ({
          parent: { part: "plinth", align: { y: "min", z: end } },
          child: { part: id, align: { y: "max", z: end } },
        }),
      ),
      ...(back === undefined
        ? []
        : [
            {
              parent: { part: "seat", align: { y: "max", z: "min" } },
              child: { part: "back", align: { y: "min", z: "max" } },
            } as const,
          ]),
      ...arms.map(
        ([side, , edge, inner]): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: "seat",
            align: { x: edge, y: "max" },
            offset: { y: arm, z: armBack },
          },
          child: { part: `arm-${side}`, align: { x: inner, y: "max" } },
        }),
      ),
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth,
        width,
        ...(back === undefined ? {} : { back }),
        // A bar stool's sitter rests each foot on its own half of the footrest.
        ...(kind === "barStool"
          ? { footrests: { left: "leftFootrest", right: "rightFootrest" } }
          : {}),
      },
      ...(kind === "barStool" ? declareFootrests(x, drop, z) : []),
      ...(back === undefined ? [] : declareBack(width, back)),
      ...arms.map(
        ([side]): Site => ({
          id: `${side}Arm`,
          kind: "surface",
          at: { part: `arm-${side}`, align: { y: "max" } },
          width: ARM,
          depth: armDepth,
        }),
      ),
      ...(kind === "bench" || kind === "backlessBench" || kind === "sofa"
        ? [
            {
              id: "lie",
              kind: "surface",
              at: { part: "seat", align: { y: "max" } },
              width,
              depth,
            } as const,
          ]
        : []),
    ],
    ...(params.fractureEnergy === undefined
      ? {}
      : {
          fragments: [
            ...legs.map(
              ([id]): IAutoMovieModelFragment => ({ id, parts: [id] }),
            ),
            ...(legs.length === 0 || back === undefined
              ? []
              : [{ id: "back", parts: ["back"], sites: ["back", "grip"] }]),
            ...(legs.length === 0 ? [] : arms).map(
              ([side]): IAutoMovieModelFragment => ({
                id: `arm-${side}`,
                parts: [`arm-${side}`],
                sites: [`${side}Arm`],
              }),
            ),
            ...(kind === "barStool"
              ? [
                  {
                    id: "footrest",
                    parts: ["footrest"],
                    sites: ["footrest", "leftFootrest", "rightFootrest"],
                  },
                ]
              : []),
          ],
        }),
    physics: {
      mass: scaled(places, { dimension: "mass" }),
      material: "composite",
      acoustic: soft ? "soft" : office ? "plastic" : "wood",
      ...(params.fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: params.fractureEnergy } }),
    },
  };
}

/** A column on a five-star base with a caster under each spoke's end. */
function declareOfficeBase(): readonly IAutoMovieModelElement[] {
  return [
    {
      id: "column",
      shape: {
        type: "strut",
        radius: 0.03,
        from: { part: null, offset: { y: 0.08 } },
        to: { part: "seat", align: { y: "min" } },
      },
      color: METAL,
    },
    ...[0, 1, 2, 3, 4].map(
      (k): IAutoMovieModelElement => ({
        id: `spoke-${k}`,
        shape: {
          type: "strut",
          radius: 0.02,
          from: { part: null, offset: { y: 0.08 } },
          to: {
            part: null,
            offset: { y: SPOKE_END },
            turn: { y: 72 * k },
            reach: { z: BASE_RADIUS },
          },
        },
        color: METAL,
      }),
    ),
    ...[0, 1, 2, 3, 4].map((k): IAutoMovieModelElement => {
      const end = (x: number): IAutoMovieModelAnchor => ({
        part: `spoke-${k}`,
        align: { y: "max" },
        axes: "model",
        offset: { x, y: CASTER.radius - SPOKE_END },
      });
      return {
        id: `caster-${k}`,
        shape: {
          type: "strut",
          radius: CASTER.radius,
          from: end(-CASTER.half),
          to: end(CASTER.half),
        },
        color: METAL,
      };
    }),
  ];
}

/**
 * The bar a bar stool's feet rest on, `drop` from the seat's top, and each
 * foot's half of it.
 */
function declareFootrests(x: Value, drop: Value, z: Value): readonly Site[] {
  return (
    [
      ["footrest", 0, scaled(2, x)],
      ["leftFootrest", scaled(0.5, x), x],
      ["rightFootrest", scaled(-0.5, x), x],
    ] as const
  ).map(([id, middle, length]) => ({
    id,
    kind: "bar",
    symmetry: "round",
    at: {
      part: "seat",
      align: { y: "max" },
      offset: { x: middle, y: drop, z },
    },
    length,
    aperture: 2 * FOOTREST,
  }));
}

/** The back is leaned on from the front and gripped along its top. */
function declareBack(width: Value, back: Value): readonly Site[] {
  return [
    {
      id: "back",
      kind: "surface",
      at: {
        part: "back",
        align: { z: "max" },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      width,
      depth: back,
    },
    {
      id: "grip",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "back",
        align: { y: "max" },
        offset: { y: -PANEL / 2 },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "power",
      aperture: PANEL,
      length: width,
    },
  ];
}
