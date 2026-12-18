import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDraw,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelFragment,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { CREATE_SEAT_UNITS } from "./CREATE_SEAT_UNITS";
import { SEAT_BANDS } from "./SEAT_BANDS";

type Kind = AutoMovieArchetypeSeat.Kind;
type Dimension = AutoMovieArchetypeSeat.Dimension;
type Site = IAutoMovieModelSite<AutoMovieArchetypeSeat.Affordance>;

interface IChoices {
  kind: Kind;
  places: "1" | "2" | "3" | "4";
}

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

/** Width of an armrest pad, metres: the 50 mm minimum of EN 1335-1:2020 Table 2. */
const ARM: number = 0.05;

/**
 * Reach of an office chair's five-star base from its column, metres: inside the
 * 415 mm underframe limit of EN 1335-1:2020 Table 2.
 */
const BASE_RADIUS: number = 0.3;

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

/** Each armrest, its side and the edges of the seat and of the arm that meet. */
const ARMS = [
  ["left", 1, "max", "min"],
  ["right", -1, "min", "max"],
] as const;

/** A chair, stool, bench or sofa with its measured contacts. */
export function createSeat(
  params: AutoMovieArchetypeSeat.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSeat.Affordance,
  Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(drawSeat(params, seed));
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSeat(dimensions.value, params));
}

function drawSeat(
  params: AutoMovieArchetypeSeat.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension, IChoices> {
  const single = (kind: Kind): IAutoMovieModelOption<Dimension> => ({
    bands: SEAT_BANDS[kind],
    choices: {
      places: { value: String(params.places ?? 1), options: { "1": {} } },
    },
  });
  const shared = (kind: Kind): IAutoMovieModelOption<Dimension> => ({
    bands: SEAT_BANDS[kind],
    choices: {
      places: {
        value: String(params.places ?? 2),
        options: { "1": {}, "2": {}, "3": {}, "4": {} },
      },
    },
  });
  const draw: IAutoMovieModelDraw<Dimension, Pick<IChoices, "kind">> = {
    family: "seat",
    units: CREATE_SEAT_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          dining: single("dining"),
          office: single("office"),
          armchair: single("armchair"),
          stool: single("stool"),
          barStool: single("barStool"),
          bench: shared("bench"),
          backlessBench: shared("backlessBench"),
          sofa: shared("sofa"),
        },
      },
    },
  };
  return draw as IAutoMovieModelDraw<Dimension, IChoices>;
}

function declareSeat(
  dimensions: IAutoMovieModelDimensions<Dimension, IChoices>,
  params: AutoMovieArchetypeSeat.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSeat.Affordance, Dimension> {
  const kind: Kind = dimensions.choices.kind;
  const places: number = Number(dimensions.choices.places);
  const { values } = dimensions;
  const height: number = values.seatHeight!;
  const round: boolean = kind === "stool" || kind === "barStool";
  const soft: boolean = kind === "sofa" || kind === "armchair";
  const office: boolean = kind === "office";
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    read: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, read);
  const scaled = (factor: number, name: string, value: number): number =>
    law([{ factor, powers: { [name]: 1 } }], { [name]: value });
  const width: number = scaled(places, "seatWidth", values.seatWidth!);
  const depth: number = round ? width : values.seatDepth!;
  const back: number | undefined = values.backHeight;
  const arm: number | undefined = values.armHeight;
  const arms = arm === undefined ? [] : ARMS;
  const legs = office || kind === "sofa" ? [] : LEGS;
  const inset = (name: string, value: number): number =>
    law(
      [
        { factor: 0.5, powers: { [name]: 1 } },
        { factor: -LEG * (round ? 3 : 1) },
      ],
      { [name]: value },
    );
  const x: number = inset("width", width);
  const z: number = inset("depth", depth);
  const right = legs.length ? scaled(-1, "x", x) : x;
  const rear = legs.length ? scaled(-1, "z", z) : z;
  const half: number = scaled(0.5, "width", width);
  const armDepth: number = scaled(0.7, "depth", depth);
  const armBack: number = scaled(-0.15, "depth", depth);
  const drop: number | undefined =
    values.footrestDrop === undefined
      ? undefined
      : scaled(-1, "footrestDrop", values.footrestDrop);
  return {
    id: params.id,
    name: NAMES[kind],
    dimensions,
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
                height: law(
                  [{ factor: 1, powers: { height: 1 } }, { factor: -SLAB }],
                  { height },
                ),
                depth,
              },
              color: CLOTH,
              density: 0.4,
            } as const,
          ]
        : []),
      ...legs.map(
        ([id, sx, sz]): IAutoMovieModelElement => ({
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
                radius: 0.012,
                from: {
                  part: "seat",
                  align: { y: "max" },
                  offset: { x: right, y: drop!, z },
                },
                to: {
                  part: "seat",
                  align: { y: "max" },
                  offset: { x, y: drop!, z },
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
      ...arms.flatMap(([side, sign, edge]): IAutoMovieModelElement[] => [
        {
          id: `arm-${side}`,
          shape: {
            type: "box",
            width: ARM,
            height: office
              ? PANEL
              : law(
                  [
                    { factor: 1, powers: { height: 1 } },
                    { factor: 1, powers: { arm: 1 } },
                  ],
                  { height, arm: arm! },
                ),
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
      ...(back === undefined
        ? []
        : [
            {
              parent: { part: "seat", align: { y: "max", z: "min" } },
              child: { part: "back", align: { y: "min", z: "max" } },
            } as const,
          ]),
      ...arms.map(
        ([side, , edge, inner]): IAutoMovieModelConnection => ({
          parent: {
            part: "seat",
            align: { x: edge, y: "max" },
            offset: { y: arm!, z: armBack },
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
      ...(kind === "barStool" ? declareFootrests(x, drop!, z) : []),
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
      mass: scaled(places, "mass", values.mass!),
      material: "composite",
      acoustic: soft ? "soft" : office ? "plastic" : "wood",
      ...(params.fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: params.fractureEnergy } }),
    },
  };
}

/** A column on a five-star base. */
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
            offset: { y: 0.04 },
            turn: { y: 72 * k },
            reach: { z: BASE_RADIUS },
          },
        },
        color: METAL,
      }),
    ),
  ];
}

/**
 * The bar a bar stool's feet rest on, `drop` from the seat's top, and each
 * foot's half of it.
 */
function declareFootrests(x: number, drop: number, z: number): readonly Site[] {
  const scaled = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { x: 1 } }] },
      { x },
    );
  return (
    [
      ["footrest", 0, scaled(2)],
      ["leftFootrest", scaled(0.5), x],
      ["rightFootrest", scaled(-0.5), x],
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
    aperture: 0.024,
  }));
}

/** The back is leaned on from the front and gripped along its top. */
function declareBack(width: number, back: number): readonly Site[] {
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
