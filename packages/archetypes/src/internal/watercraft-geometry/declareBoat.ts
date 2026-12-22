import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { BOAT_HULL_PAINT } from "./BOAT_HULL_PAINT";
import { BOAT_HULL_WOOD } from "./BOAT_HULL_WOOD";
import { BOAT_OARS_AFT } from "./BOAT_OARS_AFT";
import { BOAT_OARS_HEIGHT } from "./BOAT_OARS_HEIGHT";
import { BOAT_RECIPE_CANOE } from "./BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_LAUNCH } from "./BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_LOCK } from "./BOAT_RECIPE_LOCK";
import { BOAT_RECIPE_RAIL } from "./BOAT_RECIPE_RAIL";
import { BOAT_RECIPE_ROWBOAT } from "./BOAT_RECIPE_ROWBOAT";
import { BOAT_RECIPE_THWART } from "./BOAT_RECIPE_THWART";
import { BOAT_RECIPE_TRANSOM } from "./BOAT_RECIPE_TRANSOM";
import { BOAT_VEHICLE } from "./BOAT_VEHICLE";
import type { BoatOars } from "./BoatOars";
import { declareBoatOars } from "./declareBoatOars";

type Affordance = AutoMovieArchetypeBoat.Affordance;
type Dimension = AutoMovieArchetypeBoat.Dimension;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type BoatAnchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;

/** One seat across the boat. */
interface IThwart {
  id: Affordance;

  /** The front edge's place along the boat, the sitter's knees' side. */
  edge: Expr;
  faces: "bow" | "stern";

  /** Toward which end the sides close on the seat, so the edge there is shorter. */
  narrows: "ahead" | "astern";

  /** Whether the sitter works the oars from it. */
  works?: true;
}

/**
 * The hull's upright sides over a flat bottom of the same outline, its boards
 * and seats and, on a rowboat, its oars. The sides run parallel amidships and
 * straight to the stern and the stem.
 */
export function declareBoat(
  kind: AutoMovieArchetypeBoat.Kind,
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { bottom, middle, floor, post, plank, transom, seat, ledge } =
    BOAT_RECIPE_ESTIMATES;
  const beam: Expr = { dimension: "beam" };
  const length: Expr = { dimension: "length" };
  const depth: Expr = { dimension: "depth" };
  const keel: Expr = scaled(-1, { dimension: "draft" });
  const gunwale: Expr = { operator: "+", left: keel, right: depth };
  const ends: Expr = kind === "canoe" ? { dimension: "endHeight" } : depth;
  // The transom's half-width, zero for a canoe's sharp stern.
  const stern: Expr =
    kind === "canoe" ? 0 : scaled(BOAT_RECIPE_TRANSOM / 2, beam);
  const aft: string = kind === "canoe" ? "sternpost" : "transom";
  const paint = { color: BOAT_HULL_PAINT };
  const wood = { color: BOAT_HULL_WOOD, surface: "wood" } as const;
  function foot(x: Expr, z: Expr): BoatAnchor {
    return { part: null, offset: { x, y: keel, z } };
  }

  // The seats' common top; the oarlocks set a rower's.
  const height: Expr = {
    canoe: (): Expr => ({
      operator: "+",
      left: keel,
      right: { dimension: "seatHeight" },
    }),
    launch: (): Expr => ({
      operator: "-",
      left: gunwale,
      right: BOAT_RECIPE_LAUNCH.below,
    }),
    rowboat: (): Expr => ({
      operator: "-",
      left: { operator: "+", left: gunwale, right: BOAT_RECIPE_LOCK },
      right: scaled(BOAT_OARS_HEIGHT, beam),
    }),
  }[kind]();
  const breadth: Expr = kind === "canoe" ? 0 : scaled(BOAT_RECIPE_TRANSOM, beam);
  const port: Expr = scaled(0.5, beam);
  const bow: Expr = scaled(0.5, length);
  const aftEnd: Expr = scaled(-0.5, length);
  const quarter: Expr = scaled(middle / 2, length);
  const negQuarter: Expr = scaled(-middle / 2, length);
  // The hull's plan from the stern to the bow: a station and the half-width there.
  const plan: readonly (readonly [Expr, Expr])[] = [
    [aftEnd, kind === "canoe" ? post / 2 : stern],
    [negQuarter, port],
    [quarter, port],
    [bow, post / 2],
  ];
  const thwarts: readonly IThwart[] = seating(kind);
  const oars: BoatOars = kind === "rowboat" ? declareBoatOars() : { parts: [] };
  const boxes = declareBoxes<Dimension>([
    {
      id: "stem",
      size: [post, ends, post],
      on: foot(0, bow),
      by: { y: "min" },
      ...paint,
    },
    {
      id: aft,
      size: kind === "canoe" ? [post, ends, post] : [breadth, depth, transom],
      on: foot(0, aftEnd),
      by: { y: "min" },
      ...paint,
    },
    {
      id: "floor",
      size: [
        scaled(floor.beam, beam),
        floor.thickness,
        scaled(floor.length, length),
      ],
      on: { part: "bottom", align: { y: "max" } },
      by: { y: "min" },
      ...wood,
    },
  ]);
  // Where a level line across the boat meets the inside of one of its sides.
  function inside(side: "left" | "right", y: Expr, z: Expr): BoatAnchor {
    return {
      part: `side-${side}`,
      cast: {
        from: { part: null, offset: { y, z } },
        toward: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
      },
    };
  }
  return {
    type: "model",
    location,
    id: id ?? "boat",
    name: kind === "launch" ? "pulling boat" : kind,
    draw,
    runningGear:
      kind === "rowboat"
        ? BOAT_VEHICLE
        : { type: "hull", samples: BOAT_VEHICLE.samples },
    parts: [
      ...boxes.parts,
      {
        id: "bottom",
        shape: {
          type: "loft",
          outer: plan.map(([z, half]) =>
            slab([scaled(-1, half), half], [keel, sum(keel, bottom)], z),
          ),
        },
        ...paint,
        surface: "wood",
      },
      ...(
        [
          ["left", 1],
          ["right", -1],
        ] as const
      ).flatMap(
        ([side, sign]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => {
          const x: Expr = scaled(sign, port);
          return [
            {
              id: `side-${side}`,
              shape: {
                type: "loft",
                outer: plan.map(([z, half]) =>
                  slab(
                    [
                      scaled(sign, sum(half, -plank / 2)),
                      scaled(sign, sum(half, plank / 2)),
                    ],
                    [keel, gunwale],
                    z,
                  ),
                ),
              },
              ...paint,
            },
            {
              // The rail caps the side where it runs straight amidships.
              id: side === "left" ? "gunwale" : "gunwale-right",
              shape: {
                type: "strut",
                radius: BOAT_RECIPE_RAIL / 2,
                from: { part: null, offset: { x, y: gunwale, z: negQuarter } },
                to: { part: null, offset: { x, y: gunwale, z: quarter } },
              },
              ...wood,
            },
          ];
        },
      ),
      // Each thwart runs from the inside of one side to the other's.
      ...thwarts.map(
        ({ id: seatId, edge, faces }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `seat-${seatId}`,
          shape: {
            type: "convex",
            points: [edge, back({ edge, faces })].flatMap((z) =>
              [height, sum(height, -seat)].flatMap((y) => [
                inside("left", y, z),
                inside("right", y, z),
              ]),
            ),
          },
          ...wood,
        }),
      ),
      ...oars.parts,
    ],
    connections: [...boxes.connections, ...(oars.connections ?? [])],
    joints: oars.joints ?? [],
    sites: [
      {
        id: "floor",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: scaled(floor.beam, beam),
        depth: scaled(floor.length, length),
      },
      {
        id: "gunwale",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "gunwale",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: BOAT_RECIPE_RAIL,
        length: scaled(middle, length),
      },
      {
        id: "bow",
        kind: "ledge",
        at: { part: "stem", align: { y: "max" }, offset: { z: -ledge / 2 } },
        length: ledge,
      },
      {
        id: "stern",
        kind: "ledge",
        at: { part: aft, align: { y: "max" }, offset: { z: ledge / 2 } },
        length: kind === "canoe" ? ledge : breadth,
      },
      ...thwarts.map(
        ({
          id: seatId,
          edge,
          faces,
          narrows,
          works,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: seatId,
          kind: "seat",
          at: {
            part: `seat-${seatId}`,
            align: { y: "max", z: faces === "bow" ? "max" : "min" },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: faces === "bow" ? 1 : -1, y: 0, z: 0 },
            },
          },
          depth: BOAT_RECIPE_THWART,
          // The shorter of the seat's two edges, which the sides leave it.
          width: {
            between: (["right", "left"] as const).map((side) =>
              inside(
                side,
                height,
                (faces === "bow") === (narrows === "ahead")
                  ? edge
                  : back({ edge, faces }),
              ),
            ) as [BoatAnchor, BoatAnchor],
          },
          ...(works ? { workingSeat: true } : {}),
        }),
      ),
      ...(oars.sites ?? []),
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
}

/** A thwart's back edge, a thwart's depth behind the sitter's knees. */
function back({ edge, faces }: Pick<IThwart, "edge" | "faces">): Expr {
  return sum(edge, faces === "bow" ? -BOAT_RECIPE_THWART : BOAT_RECIPE_THWART);
}

/** A rectangle across the boat at one station, a loft's section. */
function slab(
  [left, right]: readonly [Expr, Expr],
  [low, high]: readonly [Expr, Expr],
  z: Expr,
) {
  return [
    { x: left, y: low, z },
    { x: right, y: low, z },
    { x: right, y: high, z },
    { x: left, y: high, z },
  ];
}

/** Each kind's seats. */
function seating(kind: AutoMovieArchetypeBoat.Kind): readonly IThwart[] {
  const { room } = BOAT_RECIPE_LAUNCH;
  switch (kind) {
    case "canoe":
      return [
        {
          id: "thwart0",
          edge: BOAT_RECIPE_CANOE.bow,
          faces: "bow",
          narrows: "ahead",
        },
        {
          id: "thwart1",
          edge: -BOAT_RECIPE_CANOE.stern,
          faces: "bow",
          narrows: "astern",
        },
      ];
    case "launch":
      // The middle thwart is centred amidships, the others whole rooms from it.
      return (
        [
          ["thwart0", -2, "astern"],
          ["thwart1", -1, "astern"],
          ["thwart2", 0, "ahead"],
          ["thwart3", 1, "ahead"],
          ["thwart4", 2, "ahead"],
        ] as const
      ).map(([id, rooms, narrows]) => ({
        id,
        edge: rooms * room - BOAT_RECIPE_THWART / 2,
        faces: "stern",
        narrows,
      }));
    case "rowboat":
      return [
        {
          id: "thwart0",
          edge: scaled(BOAT_OARS_AFT, { dimension: "beam" }),
          faces: "stern",
          narrows: "ahead",
          works: true,
        },
        {
          id: "thwart1",
          edge: sum(
            scaled(BOAT_OARS_AFT, { dimension: "beam" }),
            BOAT_RECIPE_ROWBOAT.forward,
          ),
          faces: "stern",
          narrows: "ahead",
        },
        {
          id: "sternSeat",
          edge: sum(
            scaled(-0.5, { dimension: "length" }),
            BOAT_RECIPE_ROWBOAT.stern,
          ),
          faces: "bow",
          narrows: "astern",
        },
      ];
  }
}
