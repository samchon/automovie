import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { BOAT_HULL_PAINT } from "./BOAT_HULL_PAINT";
import { BOAT_HULL_WOOD } from "./BOAT_HULL_WOOD";
import { BOAT_OARS_AFT } from "./BOAT_OARS_AFT";
import { BOAT_OARS_HEIGHT } from "./BOAT_OARS_HEIGHT";
import { BOAT_RECIPE_CANOE } from "./BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_DRAFT } from "./BOAT_RECIPE_DRAFT";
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
type BoatBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;

const scale = (factor: number, right: Expr): Expr => ({
  operator: "*",
  left: factor,
  right,
});

/** One seat across the boat. */
interface IThwart {
  id: Affordance;

  /**
   * The front edge's place along the boat, the sitter's knees' side; absent when
   * the seat stands a gap from another's.
   */
  edge?: Expr;

  /** The seat it stands a gap from, which is ahead of it when the gap is positive. */
  after?: { seat: Affordance; gap: number };

  /** Whether the seat's middle is the boat's middle, instead of an edge. */
  centred?: true;
  width: Expr;
  faces: "bow" | "stern";

  /** Whether the sitter works the oars from it. */
  works?: true;
}

/** The hull's flat panels, its boards and seats and, on a rowboat, its oars. */
export function declareBoat(
  kind: AutoMovieArchetypeBoat.Kind,
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { bottom, floor, post, plank, transom, seat, ledge } =
    BOAT_RECIPE_ESTIMATES;
  const beam: Expr = { dimension: "beam" };
  const length: Expr = { dimension: "length" };
  const depth: Expr = { dimension: "depth" };
  const keel: Expr =
    kind === "rowboat" ? scale(-1, { dimension: "draft" }) : -BOAT_RECIPE_DRAFT[kind];
  const gunwale: Expr = { operator: "+", left: keel, right: depth };
  const ends: Expr = kind === "canoe" ? { dimension: "endHeight" } : depth;
  // The transom's half-width, zero for a canoe's sharp stern.
  const stern: Expr =
    kind === "canoe" ? 0 : scale(BOAT_RECIPE_TRANSOM / 2, beam);
  const aft: string = kind === "canoe" ? "sternpost" : "transom";
  const paint = { color: BOAT_HULL_PAINT };
  const wood = { color: BOAT_HULL_WOOD, surface: "wood" } as const;
  function foot(x: Expr, z: Expr): BoatAnchor {
    return { part: null, offset: { x, y: keel, z } };
  }
  // One flat side panel, standing on its foot from one end to the other.
  function panel(
    name: string,
    [fromX, fromZ]: readonly [Expr, Expr],
    [toX, toZ]: readonly [Expr, Expr],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
    return {
      id: name,
      shape: {
        type: "plate",
        width: plank,
        thickness: depth,
        from: foot(fromX, fromZ),
        to: foot(toX, toZ),
        lies: "above",
      },
      ...paint,
    };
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
      right: scale(BOAT_OARS_HEIGHT, beam),
    }),
  }[kind]();
  const breadth: Expr = kind === "canoe" ? 0 : scale(BOAT_RECIPE_TRANSOM, beam);
  const port: Expr = scale(0.5, beam);
  const bow: Expr = scale(0.5, length);
  const aftEnd: Expr = scale(-0.5, length);
  const quarter: Expr = scale(0.125, length);
  const negQuarter: Expr = scale(-0.125, length);
  const thwarts: readonly IThwart[] = seating(kind, breadth);
  const oars: BoatOars = kind === "rowboat" ? declareBoatOars() : { parts: [] };
  const boxes = declareBoxes<Dimension>([
    {
      id: "bottom",
      size: [
        scale(bottom.beam, beam),
        bottom.thickness,
        scale(bottom.length, length),
      ],
      on: foot(0, 0),
      by: { y: "min" },
      ...paint,
      surface: "wood",
    },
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
        scale(floor.beam, beam),
        floor.thickness,
        scale(floor.length, length),
      ],
      on: { part: "bottom", align: { y: "max" } },
      by: { y: "min" },
      ...wood,
    },
    ...thwarts.map(
      (row): BoatBoxRow => ({
        id: `seat-${row.id}`,
        size: [row.width, seat, BOAT_RECIPE_THWART],
        on: row.after
          ? {
              part: `seat-${row.after.seat}`,
              align: { y: "max", z: "min" },
              axes: "model",
              offset: { z: row.after.gap },
            }
          : { part: null, offset: { y: height, z: row.edge ?? 0 } },
        by: row.centred
          ? { y: "max" }
          : { y: "max", z: row.faces === "bow" ? "max" : "min" },
        ...wood,
      }),
    ),
  ]);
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
          const halfBeam: Expr = scale(0.5 * sign, beam);
          const halfStern: Expr = kind === "canoe" ? 0 : scale(sign, stern);
          return [
            panel(`side-${side}-aft`, [halfStern, aftEnd], [halfBeam, 0]),
            panel(`side-${side}-fore`, [halfBeam, 0], [0, bow]),
          ];
        },
      ),
      {
        id: "gunwale",
        shape: {
          type: "strut",
          radius: BOAT_RECIPE_RAIL / 2,
          from: {
            part: null,
            offset: { x: port, y: gunwale, z: negQuarter },
          },
          to: {
            part: null,
            offset: { x: port, y: gunwale, z: quarter },
          },
        },
        ...wood,
      },
      ...oars.parts,
    ],
    connections: [...boxes.connections, ...(oars.connections ?? [])],
    joints: oars.joints ?? [],
    sites: [
      {
        id: "floor",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: scale(floor.beam, beam),
        depth: scale(floor.length, length),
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
        length: scale(0.25, length),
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
          width,
          faces,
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
          width,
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

/** Each kind's seats; a rowboat's stern seat is as wide as its transom. */
function seating(
  kind: AutoMovieArchetypeBoat.Kind,
  transom: Expr,
): readonly IThwart[] {
  const { seats } = BOAT_RECIPE_ESTIMATES;
  const beam: Expr = { dimension: "beam" };
  const length: Expr = { dimension: "length" };
  switch (kind) {
    case "canoe":
      return [
        {
          id: "thwart0",
          edge: BOAT_RECIPE_CANOE.bow,
          width: scale(seats.canoeBow, beam),
          faces: "bow",
        },
        {
          id: "thwart1",
          edge: -BOAT_RECIPE_CANOE.stern,
          width: scale(seats.canoeStern, beam),
          faces: "bow",
        },
      ];
    case "launch":
      return (
        [
          ["thwart0", "thwart1", -BOAT_RECIPE_LAUNCH.room],
          ["thwart1", "thwart2", -BOAT_RECIPE_LAUNCH.room],
          ["thwart2", undefined, 0],
          ["thwart3", "thwart2", BOAT_RECIPE_LAUNCH.room],
          ["thwart4", "thwart3", BOAT_RECIPE_LAUNCH.room],
        ] as const
      ).map(([id, seat, gap]) => ({
        id,
        ...(seat === undefined
          ? { centred: true as const }
          : { after: { seat, gap } }),
        width: scale(seats.launch, beam),
        faces: "stern",
      }));
    case "rowboat":
      return [
        {
          id: "thwart0",
          edge: scale(BOAT_OARS_AFT, beam),
          width: scale(seats.rowing, beam),
          faces: "stern",
          works: true,
        },
        {
          id: "thwart1",
          after: { seat: "thwart0", gap: BOAT_RECIPE_ROWBOAT.forward },
          width: scale(seats.forward, beam),
          faces: "stern",
        },
        {
          id: "sternSeat",
          edge: {
            operator: "+",
            left: scale(-0.5, length),
            right: BOAT_RECIPE_ROWBOAT.stern,
          },
          width: transom,
          faces: "bow",
        },
      ];
  }
}
