import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { BoatOars } from "./BoatOars";
import type { IBoatForm } from "./IBoatForm";
import type { IBoatOarStation } from "./IBoatOarStation";
import { declareBoatOars } from "./declareBoatOars";

/**
 * The hull's upright sides over a flat bottom of the same outline, its boards
 * and seats and its oars. The sides run parallel amidships and straight to the
 * stern and the stem, a sharp boat's rising to both.
 */
export function declareBoat({
  detail,
  form: { stern: end, rowing },
  name,
  thwarts: count,
  oared,
  colors,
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
  const sharp: boolean = end === "sharp";
  const ends: Expr = sharp ? quantity<Dimension>("endHeight") : depth;
  const breadth: Expr = sharp ? 0 : product("transomWidth", beam);
  // The transom's half-width, half a post where the stern closes on one.
  const stern: Expr = scaled(0.5, sharp ? post : breadth);
  const aft: string = sharp ? "sternpost" : "transom";
  const paint = { color: colors.hull };
  const wood = { color: colors.wood, surface: "wood" } as const;
  function foot(x: Expr, z: Expr): BoatAnchor {
    return { part: null, offset: { x, y: keel, z } };
  }

  // The seats' common top; the lower oarlock sets a rower's.
  const heights: Readonly<Record<IBoatForm["rowing"], Expr>> = {
    paddles: sum(keel, quantity<Dimension>("seatHeight")),
    sweeps: difference(gunwale, quantity<Dimension>("thwartBelow")),
    sculls: difference(
      sum(gunwale, quantity<Dimension>("lock")),
      quantity<Dimension>("lockOverSeat"),
    ),
  };
  const height: Expr = heights[rowing];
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
  const thwarts: readonly IThwart[] = seating(rowing, count);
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
        colors,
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
        sharp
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
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "boat",
    name,
    draw,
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
    // The rails lie half over the sides' edges, and every board ends in what it is nailed to.
    fits: [
      ...(oars.fits ?? []),
      {
        parts: [
          "gunwale", "gunwale-right",
          ...["left", "right"].flatMap((side) => [`side-${side}`, `gunwale-${side}-stern`, `gunwale-${side}-bow`]),
          "stem", aft,
        ],
        depth: scaled(0.5, rail),
      },
      { parts: ["bottom", "side-left", "side-right"], depth: scaled(0.5, plank) },
      { parts: ["stem", "bottom", "side-left", "side-right"], depth: scaled(0.5, post) },
      {
        parts: [aft, "bottom", "side-left", "side-right"],
        depth: scaled(0.5, sharp ? post : quantity<Dimension>("transomBoard")),
      },
    ],
    connections: [...boxes.connections, ...(oars.connections ?? [])],
    joints: oars.joints ?? [],
    relations: oars.relations ?? [],
    sites: touching([
      {
        id: "inside",
        at: { part: "floor", align: { y: "max" } },
        width: floorWidth,
        depth: floorLength,
      },
      {
        id: "gunwale",
        symmetry: "round",
        at: {
          part: "gunwale",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: rail,
        length: quantity<Dimension>("parallel"),
      },
      {
        id: "bow",
        at: { part: "stem", align: { y: "max" }, offset: { z: scaled(-0.5, ledge) } },
        length: ledge,
      },
      {
        id: "stern",
        at: { part: aft, align: { y: "max" }, offset: { z: scaled(0.5, ledge) } },
        length: sharp ? ledge : breadth,
      },
      ...thwarts.map(
        ({
          id: seatId,
          edge,
          faces,
          narrows,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => (sitting({
          id: seatId,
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
        })),
      ),
      ...(oars.sites ?? []),
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  if (detail !== "high") return model;
  // Keep the straight inside faces under the thwarts. Round the outer strakes
  // between the chine and the rail, sharing each section across adjacent runs.
  const drawings = (["left", "right"] as const).flatMap((side) => {
    const sign: number = side === "left" ? 1 : -1;
    const sections = plan.map(([z, half, top]) => {
      const across = (share: number): Expr => scaled(sign, sum(half, scaled(share, plank)));
      const inside: Expr = across(-0.5);
      const outside: Expr = across(0.5);
      const up = (share: number): Expr => sum(keel, scaled(share, difference(top, keel)));
      const outline = [
        { point: [keel, inside] as const, corner: true },
        { point: [top, inside] as const, corner: true },
        { point: [top, outside] as const, corner: true },
        { point: [up(0.8), across(0.95)] as const },
        // The widest place of the strake.
        { point: [up(0.55), across(1.1)] as const, corner: true },
        { point: [up(0.25), across(0.95)] as const },
        { point: [keel, outside] as const, corner: true },
      ];
      return Sketch.section<Dimension>(z, sign === 1 ? outline : outline.reverse());
    });
    return sections.slice(1).map((section, feature) => ({
      part: { path: [`side-${side}`] as const, feature },
      form: Sketch.loft<Dimension>([sections[feature]!, section], {
        type: "straight",
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 0, y: 1, z: 0 },
        v: { x: 1, y: 0, z: 0 },
      }),
    }));
  });
  return Detail.apply(model, { detail, drawings });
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
interface IBoat extends Detail.IOptions {
  form: IBoatForm;
  name: string;

  /** How many thwarts a crew with sweeps has. */
  thwarts: number;

  /** Whether the oars and their locks are fitted. */
  oared: boolean;
  colors: Readonly<Record<AutoMovieArchetypeBoat.Colored, string>>;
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

/** The crew's seats, those of sweeps by their count. */
function seating(
  rowing: IBoatForm["rowing"],
  count: number,
): readonly IThwart[] {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  switch (rowing) {
    case "paddles":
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
    case "sweeps":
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
    case "sculls":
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
