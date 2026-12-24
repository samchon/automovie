import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { BOAT_HULL_PAINT } from "./BOAT_HULL_PAINT";
import { BOAT_HULL_WOOD } from "./BOAT_HULL_WOOD";
import { BOAT_VEHICLE } from "./BOAT_VEHICLE";
import type { BoatOars } from "./BoatOars";
import type { IBoatOarStation } from "./IBoatOarStation";
import { declareBoatOars } from "./declareBoatOars";

/**
 * The hull's upright sides over a flat bottom of the same outline, its boards
 * and seats and its oars. The sides run parallel amidships and straight to the
 * stern and the stem, a canoe's rising to both.
 */
export function declareBoat({
  kind,
  thwarts: count,
  oared,
  draw,
  location,
  id,
}: IBoat): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const beam: Expr = quantity<Dimension>("beam");
  const length: Expr = quantity<Dimension>("length");
  const depth: Expr = quantity<Dimension>("depth");
  const post: Expr = quantity<Dimension>("post");
  const plank: Expr = quantity<Dimension>("plank");
  const rail: Expr = quantity<Dimension>("rail");
  const ledge: Expr = quantity<Dimension>("ledge");
  const floorWidth: Expr = product("floorWidth", beam);
  const floorLength: Expr = product("floorLength", length);
  const keel: Expr = scaled(-1, quantity<Dimension>("draft"));
  const gunwale: Expr = sum(keel, depth);
  const ends: Expr = kind === "canoe"
    ? quantity<Dimension>("endHeight")
    : depth;
  const breadth: Expr = kind === "canoe" ? 0 : product("transomWidth", beam);
  // The transom's half-width, half a post for a canoe's sharp stern.
  const stern: Expr = scaled(0.5, kind === "canoe" ? post : breadth);
  const aft: string = kind === "canoe" ? "sternpost" : "transom";
  const paint = { color: BOAT_HULL_PAINT };
  const wood = { color: BOAT_HULL_WOOD, surface: "wood" } as const;
  function foot(x: Expr, z: Expr): BoatAnchor {
    return { part: null, offset: { x, y: keel, z } };
  }

  // The seats' common top; the lower oarlock sets a rower's.
  const heights: Readonly<Record<AutoMovieArchetypeBoat.Kind, Expr>> = {
    canoe: sum(keel, quantity<Dimension>("seatHeight")),
    launch: difference(gunwale, quantity<Dimension>("thwartBelow")),
    rowboat: difference(
      sum(gunwale, quantity<Dimension>("lock")),
      quantity<Dimension>("lockOverSeat"),
    ),
  };
  const height: Expr = heights[kind];
  const port: Expr = scaled(0.5, beam);
  const bow: Expr = scaled(0.5, length);
  const aftEnd: Expr = scaled(-0.5, length);
  const quarter: Expr = scaled(0.5, quantity<Dimension>("parallel"));
  const negQuarter: Expr = scaled(-0.5, quantity<Dimension>("parallel"));
  const tip: Expr = sum(keel, ends);
  // The hull's plan from the stern to the bow: a station, the half-width there
  // and the top of the side.
  const plan: readonly (readonly [Expr, Expr, Expr])[] = [
    [aftEnd, stern, tip],
    [negQuarter, port, gunwale],
    [quarter, port, gunwale],
    [bow, scaled(0.5, post), tip],
  ];
  const thwarts: readonly IThwart[] = seating(kind, count);
  const oars: BoatOars = oared
    ? declareBoatOars(
        thwarts.flatMap(({ works, edge }) =>
          works === undefined
            ? []
            : [
                {
                  bench: works,
                  at: difference(edge, quantity<Dimension>("lockAft")),
                },
              ],
        ),
      )
    : { parts: [] };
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
      size:
        kind === "canoe"
          ? [post, ends, post]
          : [breadth, depth, quantity<Dimension>("transomBoard")],
      on: foot(0, aftEnd),
      by: { y: "min" },
      ...paint,
    },
    {
      id: "floor",
      size: [floorWidth, quantity<Dimension>("floorBoard"), floorLength],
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
      oars.rowers === undefined
        ? BOAT_VEHICLE
        : { ...BOAT_VEHICLE, rowers: oars.rowers },
    parts: [
      ...boxes.parts,
      {
        id: "bottom",
        shape: {
          type: "loft",
          outer: plan.map(([z, half]) =>
            slab(
              [scaled(-1, half), half],
              [keel, sum(keel, quantity<Dimension>("bottomBoard"))],
              z,
            ),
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
          return [
            {
              id: `side-${side}`,
              shape: {
                type: "loft",
                outer: plan.map(([z, half, top]) =>
                  slab(
                    [
                      scaled(sign, difference(half, scaled(0.5, plank))),
                      scaled(sign, sum(half, scaled(0.5, plank))),
                    ],
                    [keel, top],
                    z,
                  ),
                ),
              },
              ...paint,
            },
            // The rail caps the side amidships and on to both ends.
            ...(
              [
                [side === "left" ? "gunwale" : "gunwale-right", 1],
                [`gunwale-${side}-stern`, 0],
                [`gunwale-${side}-bow`, 2],
              ] as const
            ).map(
              ([railId, run]): IAutoMovieModelDeclaration.INode<
                IAutoMovieModelElement,
                Dimension
              > => {
                const [from, to] = [plan[run]!, plan[run + 1]!].map(
                  ([z, half, top]): BoatAnchor => ({
                    part: null,
                    offset: { x: scaled(sign, half), y: top, z },
                  }),
                );
                return {
                  id: railId,
                  shape: {
                    type: "strut",
                    radius: scaled(0.5, rail),
                    from: from!,
                    to: to!,
                  },
                  ...wood,
                };
              },
            ),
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
              [height, difference(height, quantity<Dimension>("seatBoard"))].flatMap((
                y,
              ) => [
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
    sites: touching([
      {
        id: "floor",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: floorWidth,
        depth: floorLength,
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
        aperture: rail,
        length: quantity<Dimension>("parallel"),
      },
      {
        id: "bow",
        kind: "ledge",
        at: { part: "stem", align: { y: "max" }, offset: { z: scaled(-0.5, ledge) } },
        length: ledge,
      },
      {
        id: "stern",
        kind: "ledge",
        at: { part: aft, align: { y: "max" }, offset: { z: scaled(0.5, ledge) } },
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
          depth: quantity<Dimension>("thwartDepth"),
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
          ...(oared && works !== undefined ? { workingSeat: true } : {}),
        }),
      ),
      ...(oars.sites ?? []),
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
}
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

  /** The locks its crew pull from it, by what their ids end with. */
  works?: IBoatOarStation["bench"];
}

/** What a boat is built of. */
interface IBoat {
  kind: AutoMovieArchetypeBoat.Kind;

  /** How many thwarts a launch has. */
  thwarts: number;

  /** Whether the oars and their locks are fitted. */
  oared: boolean;
  draw: IAutoMovieModelDraw<Dimension>;
  location?: IAutoMovieCompilerLocation;
  id: string | undefined;
}

/** A thwart's back edge, a thwart's depth behind the sitter's knees. */
function back({ edge, faces }: Pick<IThwart, "edge" | "faces">): Expr {
  return sum(
    edge,
    scaled(faces === "bow" ? -1 : 1, quantity<Dimension>("thwartDepth")),
  );
}

/** A dimension that is a share of a length. */
function product(share: Dimension, whole: Expr): Expr {
  return { operator: "*", left: quantity<Dimension>(share), right: whole };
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

/** Each kind's seats, a launch's by their count. */
function seating(
  kind: AutoMovieArchetypeBoat.Kind,
  count: number,
): readonly IThwart[] {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  switch (kind) {
    case "canoe":
      return [
        {
          id: "thwart0",
          edge: own("bowSeatAhead"),
          faces: "bow",
          narrows: "ahead",
        },
        {
          id: "thwart1",
          edge: scaled(-1, own("sternSeatAstern")),
          faces: "bow",
          narrows: "astern",
        },
      ];
    case "launch":
      // The thwarts stand whole rooms apart, as many ahead of the middle as astern.
      return Array.from({ length: count }, (_, bench): IThwart => {
        const rooms: number = bench - (count - 1) / 2;
        return {
          id: `thwart${bench}`,
          edge: difference(
            scaled(rooms, own("thwartRoom")),
            scaled(0.5, own("thwartDepth")),
          ),
          faces: "stern",
          narrows: rooms < 0 ? "astern" : "ahead",
          works: bench,
        };
      });
    case "rowboat":
      return [
        {
          id: "thwart0",
          // The oarlocks stand amidships.
          edge: own("lockAft"),
          faces: "stern",
          narrows: "ahead",
          works: "",
        },
        {
          id: "thwart1",
          edge: sum(own("lockAft"), own("forwardThwart")),
          faces: "stern",
          narrows: "ahead",
        },
        {
          id: "sternSeat",
          edge: sum(scaled(-0.5, own("length")), own("sternThwart")),
          faces: "bow",
          narrows: "astern",
        },
      ];
  }
}
