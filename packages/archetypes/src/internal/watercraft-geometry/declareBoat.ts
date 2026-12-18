import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
import type { BoatOars } from "./BoatOars";
import { declareBoatOars } from "./declareBoatOars";

/** One seat across the boat. */
interface IThwart {
  id: AutoMovieArchetypeBoat.Affordance;

  /**
   * The front edge's place along the boat, the sitter's knees' side; absent when
   * the seat stands a gap from another's.
   */
  edge?: number;

  /** The seat it stands a gap from, which is ahead of it when the gap is positive. */
  after?: { seat: AutoMovieArchetypeBoat.Affordance; gap: number };

  /** Whether the seat's middle is the boat's middle, instead of an edge. */
  centred?: true;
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
  const keel: number = sumArchetypeTerms([
    -1,
    dimensions.values.draft ?? BOAT_RECIPE_DRAFT[kind],
  ]);
  const gunwale: number = sumArchetypeTerms([1, keel], [1, d.depth]);
  const ends: number = kind === "canoe" ? d.endHeight : d.depth;
  // The transom's half-width, zero for a canoe's sharp stern.
  const stern: number =
    kind === "canoe" ? 0 : sumArchetypeTerms([BOAT_RECIPE_TRANSOM / 2, d.beam]);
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
  ): IAutoMovieModelElement {
    return {
      id: name,
      shape: {
        type: "plate",
        width: plank,
        thickness: d.depth,
        from: foot(fromX, fromZ),
        to: foot(toX, toZ),
        lies: "above",
      },
      ...paint,
    };
  }

  // The seats' common top; the oarlocks set a rower's.
  const height: number = {
    canoe: (): number => sumArchetypeTerms([1, keel], [1, d.seatHeight]),
    launch: (): number =>
      sumArchetypeTerms([1, gunwale], [-BOAT_RECIPE_LAUNCH.below]),
    rowboat: (): number =>
      sumArchetypeTerms(
        [1, gunwale],
        [BOAT_RECIPE_LOCK],
        [-BOAT_OARS_HEIGHT, d.beam],
      ),
  }[kind]();
  const breadth: number = sumArchetypeTerms([2, stern]);
  const port: number = sumArchetypeTerms([0.5, d.beam]);
  const bow: number = sumArchetypeTerms([0.5, d.length]);
  const quarter: number = sumArchetypeTerms([0.125, d.length]);
  const thwarts: readonly IThwart[] = seating(kind, d, breadth);
  const oars: BoatOars = kind === "rowboat" ? declareBoatOars(d) : { parts: [] };
  const boxes = declareBoxes([
    {
      id: "bottom",
      size: [
        sumArchetypeTerms([bottom.beam, d.beam]),
        bottom.thickness,
        sumArchetypeTerms([bottom.length, d.length]),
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
      size:
        kind === "canoe" ? [post, ends, post] : [breadth, d.depth, transom],
      on: foot(0, sumArchetypeTerms([-1, bow])),
      by: { y: "min" },
      ...paint,
    },
    {
      id: "floor",
      size: [
        sumArchetypeTerms([floor.beam, d.beam]),
        floor.thickness,
        sumArchetypeTerms([floor.length, d.length]),
      ],
      on: { part: "bottom", align: { y: "max" } },
      by: { y: "min" },
      ...wood,
    },
    ...thwarts.map(
      (row): IBoxRow => ({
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
    id,
    name: kind === "launch" ? "pulling boat" : kind,
    dimensions,
    parts: [
      ...boxes.parts,
      ...(
        [
          ["left", 1],
          ["right", -1],
        ] as const
      ).flatMap(([side, sign]): IAutoMovieModelElement[] => {
        const beam: number = sumArchetypeTerms([sign, port]);
        return [
          panel(
            `side-${side}-aft`,
            [sumArchetypeTerms([sign, stern]), sumArchetypeTerms([-1, bow])],
            [beam, 0],
          ),
          panel(`side-${side}-fore`, [beam, 0], [0, bow]),
        ];
      }),
      {
        id: "gunwale",
        shape: {
          type: "strut",
          radius: BOAT_RECIPE_RAIL / 2,
          from: {
            part: null,
            offset: { x: port, y: gunwale, z: sumArchetypeTerms([-1, quarter]) },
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
        width: sumArchetypeTerms([floor.beam, d.beam]),
        depth: sumArchetypeTerms([floor.length, d.length]),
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
        length: sumArchetypeTerms([0.25, d.length]),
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
          width: sumArchetypeTerms([seats.canoeBow, beam]),
          faces: "bow",
        },
        {
          id: "thwart1",
          edge: -BOAT_RECIPE_CANOE.stern,
          width: sumArchetypeTerms([seats.canoeStern, beam]),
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
        width: sumArchetypeTerms([seats.launch, beam]),
        faces: "stern",
      }));
    case "rowboat":
      return [
        {
          id: "thwart0",
          edge: sumArchetypeTerms([BOAT_OARS_AFT, beam]),
          width: sumArchetypeTerms([seats.rowing, beam]),
          faces: "stern",
          works: true,
        },
        {
          id: "thwart1",
          after: { seat: "thwart0", gap: BOAT_RECIPE_ROWBOAT.forward },
          width: sumArchetypeTerms([seats.forward, beam]),
          faces: "stern",
        },
        {
          id: "sternSeat",
          edge: sumArchetypeTerms([-0.5, length], [BOAT_RECIPE_ROWBOAT.stern]),
          width: transom,
          faces: "bow",
        },
      ];
  }
}
