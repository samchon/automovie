import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IKendoPiece } from "./IKendoPiece";
import { KENDO_ARMOUR_DENSITIES } from "./KENDO_ARMOUR_DENSITIES";
import { kendoPad } from "./kendoPad";

/**
 * The do: a rigid plate bent round the trunk's front and flanks, and the padded
 * chest that stands on it.
 */
export function declareKendoDo(
  params: AutoMovieArchetypeKendoArmour.IParams,
): IKendoPiece {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const pad = quantity<Dimension>("padThickness");
  const wrap = quantity<Dimension>("wrap");
  const plateHeight = quantity<Dimension>("plateHeight");
  const chestHeight = difference(height, plateHeight);
  const half = scaled(0.5, width);
  const foot = scaled(-0.5, height);
  const back = difference(depth, wrap);
  // A band of the half ellipse round the trunk, `pad` thick, between two angles.
  const band = (
    from: Measure,
    to: Measure,
  ): readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelOutlinePoint,
    Dimension
  >[] => [
    {
      center: { x: 0, y: 0 },
      radii: { x: half, y: wrap },
      from,
      to,
      segments: 24,
    },
    {
      center: { x: 0, y: 0 },
      radii: { x: difference(half, pad), y: difference(wrap, pad) },
      from: to,
      to: from,
      segments: 24,
    },
  ];
  const chest = scaled(0.5, quantity<Dimension>("chestArc"));
  return {
    parts: [
      {
        id: "plate",
        color: "#2b1d1a",
        density: params.densities?.plate ?? KENDO_ARMOUR_DENSITIES.plate,
        shape: { type: "extrusion", outer: band(0, 180), depth: plateHeight },
      },
      {
        id: "chest",
        ...kendoPad(params),
        shape: {
          type: "extrusion",
          outer: band(difference(90, chest), sum(90, chest)),
          depth: chestHeight,
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: sum(foot, scaled(0.5, plateHeight)), z: back },
          turn: { x: 90 },
        },
        child: { part: "plate" },
      },
      {
        parent: {
          part: null,
          offset: {
            y: sum(sum(foot, plateHeight), scaled(0.5, chestHeight)),
            z: back,
          },
          turn: { x: 90 },
        },
        child: { part: "chest" },
      },
    ],
    sites: touching([
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
      },
      // The struck side is where the plate turns from the front to the flank:
      // nearest to the corner in which those two would meet.
      ...(
        [
          ["hidariDo", 0.5],
          ["migiDo", -0.5],
        ] as const
      ).map(([id, side]) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: "plate",
          nearest: {
            part: null,
            offset: {
              x: scaled(side, width),
              y: sum(foot, scaled(0.5, plateHeight)),
              z: depth,
            },
          },
        },
      })),
    ]),
  };
}
type Dimension = AutoMovieArchetypeKendoArmour.Dimension;

type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
