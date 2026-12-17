import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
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
import { type BoatOars, declareBoatOars } from "./declareBoatOars";

/** One seat across the boat. */
interface IThwart {
  id: AutoMovieArchetypeBoat.Affordance;

  /** The front edge's place along the boat, the sitter's knees' side. */
  edge: number;
  width: number;
  faces: "bow" | "stern";

  /** Whether the sitter works the oars from it. */
  works?: true;
}

/** The hull's flat panels, its boards and seats and, on a rowboat, its oars. */
export function declareBoat(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBoat.Dimension,
    { kind: AutoMovieArchetypeBoat.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBoat.Affordance,
  AutoMovieArchetypeBoat.Dimension
> {
  const { kind } = dimensions.choices;
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBoat.Dimension, number>
  >;
  const { bottom, floor, post, plank, transom, seat, ledge } =
    BOAT_RECIPE_ESTIMATES;
  const keel: number = -(dimensions.values.draft ?? BOAT_RECIPE_DRAFT[kind]);
  const gunwale: number = keel + d.depth;
  const ends: number = kind === "canoe" ? d.endHeight : d.depth;
  // The transom's half-width, zero for a canoe's sharp stern.
  const stern: number =
    kind === "canoe" ? 0 : (BOAT_RECIPE_TRANSOM * d.beam) / 2;
  const aft: string = kind === "canoe" ? "sternpost" : "transom";
  const paint = { color: BOAT_HULL_PAINT };
  const wood = { color: BOAT_HULL_WOOD, surface: "wood" } as const;
  function foot(x: number, z: number): IAutoMovieModelAnchor {
    return { part: null, offset: { x, y: keel, z } };
  }
  // One flat side panel, standing on its foot from one end to the other.
  function panel(
    name: string,
    [fromX, fromZ]: readonly [number, number],
    [toX, toZ]: readonly [number, number],
  ): IBoxRow {
    return {
      id: name,
      size: [plank, d.depth, Math.hypot(toX - fromX, toZ - fromZ)],
      on: {
        ...foot(fromX, fromZ),
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: { x: toZ - fromZ, y: 0, z: fromX - toX },
        },
      },
      by: { y: "min", z: "min" },
      ...paint,
    };
  }

  // The seats' common top; the oarlocks set a rower's.
  const height: number = {
    canoe: keel + d.seatHeight,
    launch: gunwale - BOAT_RECIPE_LAUNCH.below,
    rowboat: gunwale + BOAT_RECIPE_LOCK - BOAT_OARS_HEIGHT * d.beam,
  }[kind];
  const thwarts: readonly IThwart[] = seating(kind, d, 2 * stern);
  const oars: BoatOars = kind === "rowboat" ? declareBoatOars(d) : { parts: [] };
  const boxes = declareBoxes([
    {
      id: "bottom",
      size: [d.beam * bottom.beam, bottom.thickness, d.length * bottom.length],
      on: foot(0, 0),
      by: { y: "min" },
      ...paint,
      surface: "wood",
    },
    ...(
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).flatMap(([side, sign]): IBoxRow[] => [
      panel(
        `side-${side}-aft`,
        [sign * stern, -d.length / 2],
        [(sign * d.beam) / 2, 0],
      ),
      panel(`side-${side}-fore`, [(sign * d.beam) / 2, 0], [0, d.length / 2]),
    ]),
    {
      id: "stem",
      size: [post, ends, post],
      on: foot(0, d.length / 2),
      by: { y: "min" },
      ...paint,
    },
    {
      id: aft,
      size:
        kind === "canoe" ? [post, ends, post] : [2 * stern, d.depth, transom],
      on: foot(0, -d.length / 2),
      by: { y: "min" },
      ...paint,
    },
    {
      id: "floor",
      size: [d.beam * floor.beam, floor.thickness, d.length * floor.length],
      on: { part: "bottom", align: { y: "max" } },
      by: { y: "min" },
      ...wood,
    },
    ...thwarts.map(
      (row): IBoxRow => ({
        id: `seat-${row.id}`,
        size: [row.width, seat, BOAT_RECIPE_THWART],
        on: { part: null, offset: { y: height, z: row.edge } },
        by: { y: "max", z: row.faces === "bow" ? "max" : "min" },
        ...wood,
      }),
    ),
  ]);
  return {
    id,
    name: kind === "launch" ? "pulling boat" : kind,
    dimensions,
    parts: [
      ...boxes.parts,
      {
        id: "gunwale",
        shape: {
          type: "strut",
          radius: BOAT_RECIPE_RAIL / 2,
          from: {
            part: null,
            offset: { x: d.beam / 2, y: gunwale, z: -d.length / 8 },
          },
          to: {
            part: null,
            offset: { x: d.beam / 2, y: gunwale, z: d.length / 8 },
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
        width: d.beam * floor.beam,
        depth: d.length * floor.length,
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
        length: d.length / 4,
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
        length: kind === "canoe" ? ledge : 2 * stern,
      },
      ...thwarts.map(
        ({
          id: seatId,
          width,
          faces,
          works,
        }): IAutoMovieModelSite<AutoMovieArchetypeBoat.Affordance> => ({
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
    physics: { mass: d.mass, material: "composite", acoustic: "wood" },
  };
}

/** Each kind's seats; a rowboat's stern seat is as wide as its transom. */
function seating(
  kind: AutoMovieArchetypeBoat.Kind,
  { beam, length }: Readonly<Record<"beam" | "length", number>>,
  transom: number,
): readonly IThwart[] {
  const { seats } = BOAT_RECIPE_ESTIMATES;
  switch (kind) {
    case "canoe":
      return [
        {
          id: "thwart0",
          edge: BOAT_RECIPE_CANOE.bow,
          width: beam * seats.canoeBow,
          faces: "bow",
        },
        {
          id: "thwart1",
          edge: -BOAT_RECIPE_CANOE.stern,
          width: beam * seats.canoeStern,
          faces: "bow",
        },
      ];
    case "launch":
      return (
        ["thwart0", "thwart1", "thwart2", "thwart3", "thwart4"] as const
      ).map((id, k) => ({
        id,
        edge: (k - 2) * BOAT_RECIPE_LAUNCH.room - BOAT_RECIPE_THWART / 2,
        width: beam * seats.launch,
        faces: "stern",
      }));
    case "rowboat":
      return [
        {
          id: "thwart0",
          edge: BOAT_OARS_AFT * beam,
          width: beam * seats.rowing,
          faces: "stern",
          works: true,
        },
        {
          id: "thwart1",
          edge: BOAT_OARS_AFT * beam + BOAT_RECIPE_ROWBOAT.forward,
          width: beam * seats.forward,
          faces: "stern",
        },
        {
          id: "sternSeat",
          edge: -length / 2 + BOAT_RECIPE_ROWBOAT.stern,
          width: transom,
          faces: "bow",
        },
      ];
  }
}
