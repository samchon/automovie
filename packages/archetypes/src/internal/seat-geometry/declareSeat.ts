import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelFragment,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { roundSection } from "../container-geometry/roundSection";
import { roundedPanel } from "../table-geometry/roundedPanel";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SEAT_COLORS } from "./SEAT_COLORS";
import { declareOfficeBase } from "./declareOfficeBase";
import { sitting } from "../contact-surfaces/sitting";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Site = Node<IAutoMovieModelSite<AutoMovieArchetypeSeat.Affordance>>;

/**
 * Each leg, the signs of its corner across and along the seat, and its bearing
 * from the front under a round one, degrees.
 */
const LEGS = [
  ["leg-front-left", 1, 1, 45],
  ["leg-front-right", -1, 1, -45],
  ["leg-back-left", 1, -1, 135],
  ["leg-back-right", -1, -1, -135],
] as const;

/** The boards under a raised plinth's front and rear and their end of the plinth. */
const BOARDS = [
  ["board-front", "max"],
  ["board-rear", "min"],
] as const;

/** Each armrest, its side and the edges of the seat and of the arm that meet. */
const ARMS = [
  ["left", 1, "max", "min"],
  ["right", -1, "min", "max"],
] as const;

/** The parts of one seat, how they meet and where a body touches them. */
export function declareSeat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSeat.IParams,
  form: AutoMovieArchetypeSeat.IForm,
  places: number,
  detail?: Detail.TMode,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSeat.Affordance, Dimension> {
  const height = quantity<Dimension>("seatHeight");
  const slab = quantity<Dimension>("slab");
  const panel = quantity<Dimension>("panel");
  const arm = quantity<Dimension>("armHeight");
  const colors = { ...SEAT_COLORS, ...params.colors };
  const { base, footrest, upholstered: soft } = form;
  const round: boolean = form.pan === "round";
  const backed: boolean = form.back !== "none";
  const reclining: boolean = form.back === "reclining";
  const posts: boolean = form.arms === "posts";
  const width: Value = scaled(places, quantity<Dimension>("seatWidth"));
  const depth: Value = round ? width : quantity<Dimension>("seatDepth");
  const arms = form.arms === "none" ? [] : ARMS;
  const legs = base === "legs" ? LEGS : [];
  // A plinth on feet: arms and edge boards hang a lip below the plinth.
  const raised: boolean = base === "plinth" && params.footHeight !== undefined;
  const foot: Value = raised ? quantity<Dimension>("footHeight") : 0;
  const underside: Value = raised ? sum(foot, quantity<Dimension>("lip")) : 0;
  const plinth: Value = difference(difference(height, slab), underside);
  /** How far the back reaches below the seat's top to what holds it. */
  const held: Value = reclining
    ? scaled(0.5, slab)
    : base === "plinth"
      ? sum(slab, plinth)
      : slab;
  const radius: Value = scaled(0.5, quantity<Dimension>("leg"));
  const x: Value = difference(scaled(0.5, width), radius);
  const z: Value = difference(scaled(0.5, depth), radius);
  const corner = (sx: number, sz: number) => ({
    x: scaled(sx, x),
    z: scaled(sz, z),
  });
  /** A leg's place in its corner, or a leg's radius inside a round seat's rim. */
  const under = ([, sx, sz, bearing]: (typeof LEGS)[number]) =>
    round
      ? { turn: { y: bearing }, reach: { z: x } }
      : { offset: corner(sx, sz) };
  // Keep the original matte finish as an authored appearance.
  const roughness = 0.8;
  const cloth = { color: colors.cloth, roughness } as const;
  const wood = { color: colors.wood, surface: "wood", roughness } as const;
  const steel = {
    hollow: quantity<Dimension>("tube"),
    color: colors.metal,
    roughness,
    surface: "steel",
    density: MATERIAL_DENSITIES.steel,
  } as const;
  // Beside steel tubes the slab, the back and the legs are wooden boards.
  const wooden =
    base === "column" || footrest
      ? { density: MATERIAL_DENSITIES.birch }
      : {};
  const board = {
    ...(soft ? cloth : wood),
    ...wooden,
  };
  const backHeight = sum(quantity<Dimension>("backHeight"), held);
  const armHeight = posts ? panel : difference(sum(height, arm), foot);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeSeat.Affordance, Dimension> = {
    type: "model",
    id: params.id ?? "seat",
    location: params.location,
    name: form.name,
    draw,
    parts: [
      {
        id: "seat",
        shape: round
          ? { type: "cylinder", radius: scaled(0.5, width), height: slab }
          : { type: "box", width, height: slab, depth },
        ...board,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      ...(form.base === "column"
        ? declareOfficeBase(colors.metal, form.spokes).map((part) => ({ roughness, ...part }))
        : []),
      ...(base === "plinth"
        ? [
            {
              id: "plinth",
              shape: { type: "box", width, height: plinth, depth },
              hollow: panel,
              ...cloth,
            } as const,
          ]
        : []),
      ...(raised ? BOARDS : []).map(
        ([id]): Node<IAutoMovieModelElement> => ({
          id,
          shape: {
            type: "box",
            width,
            height: quantity<Dimension>("lip"),
            depth: quantity<Dimension>("board"),
          },
          ...wood,
        }),
      ),
      ...(raised ? LEGS : []).map(
        ([id, sx, sz]): Node<IAutoMovieModelElement> => ({
          id: `foot-${id}`,
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: corner(sx, sz) },
            to: { part: null, offset: { ...corner(sx, sz), y: underside } },
          },
          ...wood,
        }),
      ),
      ...legs.map(
        (leg): Node<IAutoMovieModelElement> => ({
          id: leg[0],
          shape: {
            type: "strut",
            radius,
            from: { part: null, ...under(leg) },
            to: { part: "seat", align: { y: "min" }, ...under(leg) },
          },
          ...wood,
          ...wooden,
        }),
      ),
      ...(footrest
        ? [
            {
              id: "footrest",
              shape: {
                type: "strut",
                radius: scaled(0.5, quantity<Dimension>("footrest")),
                from: {
                  part: "seat",
                  align: { y: "max" },
                  offset: { y: scaled(-1, quantity<Dimension>("footrestDrop")) },
                  ...under(LEGS[1]),
                },
                to: {
                  part: "seat",
                  align: { y: "max" },
                  offset: { y: scaled(-1, quantity<Dimension>("footrestDrop")) },
                  ...under(LEGS[0]),
                },
              },
              ...steel,
            } as const,
          ]
        : []),
      ...(backed
        ? [
            {
              id: "back",
              shape: {
                type: "box",
                width,
                height: backHeight,
                depth: panel,
              },
              ...board,
            } as const,
          ]
        : []),
      ...(reclining
        ? [
            {
              // The pin the back turns on, along the middle of the slab's rear.
              id: "back-pin",
              shape: {
                type: "strut",
                radius: scaled(0.5, panel),
                from: { part: "seat", align: { x: "min", z: "min" } },
                to: { part: "seat", align: { x: "max", z: "min" } },
              },
              ...steel,
            } as const,
          ]
        : []),
      ...arms.flatMap(([side, sign, edge]): Node<IAutoMovieModelElement>[] => [
        {
          id: `arm-${side}`,
          shape: {
            type: "box",
            width: quantity<Dimension>("arm"),
            height: armHeight,
            depth: quantity<Dimension>("armLength"),
          },
          ...(posts
            ? {
                color: colors.metal,
                roughness,
                surface: "plastic",
                density: MATERIAL_DENSITIES.polypropylene,
              }
            : cloth),
        },
        ...(posts
          ? [
              {
                id: `arm-post-${side}`,
                shape: {
                  type: "strut",
                  radius: scaled(0.5, quantity<Dimension>("post")),
                  from: {
                    part: "seat",
                    align: { x: edge, z: "min" },
                    offset: {
                      x: scaled(-0.5 * sign, quantity<Dimension>("post")),
                      z: scaled(0.5, quantity<Dimension>("armLength")),
                    },
                  },
                  to: { part: `arm-${side}`, align: { y: "min" } },
                },
                ...steel,
              } as const,
            ]
          : []),
      ]),
    ],
    // Bars and spokes end in the axes of the bars that carry them, and what is screwed
    // to the seat stands in its edge.
    fits: [
      ...(form.base === "column"
        ? [
            {
              parts: ["column", ...Array.from({ length: form.spokes }, (_, k) => `spoke-${k}`)],
              depth: {
                operator: "max" as const,
                left: scaled(0.5, quantity<Dimension>("column")),
                right: scaled(0.5, quantity<Dimension>("spoke")),
              },
            },
            ...Array.from({ length: form.spokes }, (_, k) => ({
              parts: [`spoke-${k}`, `caster-${k}`],
              depth: scaled(0.5, quantity<Dimension>("spoke")),
            })),
          ]
        : []),
      ...(raised
        ? [{ parts: [...BOARDS.map(([id]) => id), ...LEGS.map(([id]) => `foot-${id}`)], depth: radius }]
        : []),
      ...(footrest ? [{ parts: ["footrest", LEGS[0][0], LEGS[1][0]], depth: radius }] : []),
      ...(reclining ? [{ parts: ["seat", "back", "back-pin"], depth: scaled(0.5, panel) }] : []),
      ...(posts ? arms.map(([side]) => ({ parts: ["seat", `arm-post-${side}`], depth: scaled(0.5, slab) })) : []),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "seat", align: { y: "max" } },
      },
      ...(base === "plinth"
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
      ...(backed
        ? [
            {
              // The back's front face lies on the rear of the seat.
              parent: {
                part: "seat",
                align: { y: "max", z: "min" },
                offset: { y: scaled(-1, held) },
              },
              child: { part: "back", align: { y: "min", z: "max" } },
            } as const,
          ]
        : []),
      ...arms.map(
        ([side, , edge, inner]): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: "seat",
            align: { x: edge, y: "max", z: "min" },
            offset: { y: arm },
          },
          child: { part: `arm-${side}`, align: { x: inner, y: "max", z: "min" } },
        }),
      ),
    ],
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth,
        width,
      }),
      ...(footrest ? FOOTRESTS : []),
      ...(backed ? declareBack(width) : []),
      ...arms.map(
        ([side]): Site => ({
          id: `${side}Arm`,
          at: { part: `arm-${side}`, align: { y: "max" } },
          width: quantity<Dimension>("arm"),
          depth: quantity<Dimension>("armLength"),
        }),
      ),
      ...(form.shared
        ? [
            {
              id: "top",
              at: { part: "seat", align: { y: "max" } },
              width,
              depth,
            } as const,
          ]
        : []),
    ]),
    ...(params.fractureEnergy === undefined
      ? {}
      : {
          fragments: [
            ...legs.map(
              ([id]): IAutoMovieModelFragment => ({ id, parts: [id] }),
            ),
            ...(legs.length === 0 || !backed
              ? []
              : [{ id: "back", parts: ["back"], sites: ["back", "grip"] }]),
            ...(legs.length === 0 ? [] : arms).map(
              ([side]): IAutoMovieModelFragment => ({
                id: `arm-${side}`,
                parts: [`arm-${side}`],
                sites: [`${side}Arm`],
              }),
            ),
            ...(footrest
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
      mass: scaled(places, quantity<Dimension>("mass")),
      material: "composite",
      acoustic: soft ? "soft" : base === "column" ? "plastic" : "wood",
      ...(params.fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: params.fractureEnergy } }),
    },
  };
  if (detail !== "high") return model;
  // Upholstery rolls farther around the corner than a routed wooden edge.
  const roll: number = soft ? 0.42 : 0.18;
  const edge = base === "legs" ? scaled(0.3, radius) : scaled(0.03, width);
  const pan = round
    ? Sketch.loft([
        roundSection(scaled(-0.5, slab), difference(scaled(0.5, width), edge)),
        roundSection(0, difference(scaled(0.5, width), scaled(0.3, edge))),
        roundSection(scaled(0.5, slab), scaled(0.5, width)),
      ])
    : roundedPanel(width, slab, depth, roll);
  return Detail.apply(model, {
    detail,
    drawings: [
      { part: "seat", form: pan },
      ...(round ? legs.map(([part]) => {
        const half = scaled(0.5, difference(height, slab));
        return {
          part,
          form: Sketch.loft([
            roundSection(scaled(-1, half), scaled(0.8, radius)),
            roundSection(0, radius),
            roundSection(half, difference(radius, edge)),
          ]),
        };
      }) : []),
      ...(backed ? [{ part: "back", form: roundedPanel(width, backHeight, panel, roll) }] : []),
      ...arms.map(([side]) => ({
        part: `arm-${side}`,
        form: roundedPanel(quantity<Dimension>("arm"), armHeight, quantity<Dimension>("armLength"), roll),
      })),
    ],
  });
}

/** The bar a sitter's feet rest on and each foot's half of it. */
const FOOTRESTS = (
  [
    ["footrest", "min", "max"],
    ["leftFootrest", "center", "max"],
    ["rightFootrest", "min", "center"],
  ] as const
).map(
  ([id, from, to]): Site => ({
    id,
    symmetry: "round",
    at: {
      part: "footrest",
      align: { y: from },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
    to: { part: "footrest", align: { y: to } },
    aperture: quantity<Dimension>("footrest"),
  }),
);

/** The back is leaned on from the front and gripped along its top. */
function declareBack(width: Value): readonly Site[] {
  const tall = quantity<Dimension>("backHeight");
  const panel = quantity<Dimension>("panel");
  return [
    {
      id: "back",
      at: {
        part: "back",
        align: { y: "max", z: "max" },
        // The part of it over the seat.
        offset: { y: scaled(-0.5, tall) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      width,
      depth: tall,
    },
    {
      id: "grip",
      symmetry: "none",
      at: {
        part: "back",
        align: { y: "max" },
        offset: { y: scaled(-0.5, panel) },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: panel,
      length: width,
    },
  ];
}
