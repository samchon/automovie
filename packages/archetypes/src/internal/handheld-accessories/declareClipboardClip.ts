import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClipboard } from "../../models/props/equipment/AutoMovieArchetypeClipboard";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { extrudedPart } from "../device-parts/extrudedPart";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";

type Dimension = StationeryDrawDimension;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeClipboard.Affordance,
  Dimension
>;

const STEEL: string = "#c3c7cb";

/** How far the tail stands above the hinge, as a share of its reach. */
const KICK: number = 1 / 3;

/**
 * A steel lever clip across the far edge of the part `board`: a bent sheet
 * between two cheeks, its jaw lying on the board and its tail standing up over
 * the edge, where a thumb presses it down.
 */
export function declareClipboardClip(): Required<
  Pick<Declaration, "parts" | "connections" | "joints" | "sites">
> {
  const width = quantity<Dimension>("clipWidth");
  const jaw = scaled<Dimension>(-1, quantity("clipLength"));
  const rise = quantity<Dimension>("clipRise");
  const tail = quantity<Dimension>("clipTail");
  const sheet = quantity<Dimension>("clipThickness");
  const kick = sum<Dimension>(rise, scaled(KICK, tail));
  const far = { y: "max", z: "min" } as const;
  return {
    parts: [
      {
        // The side of the bent sheet, its `+X` toward the board's far edge.
        ...extrudedPart<Dimension>(
          "clip",
          [
            { x: jaw, y: 0 },
            { x: 0, y: rise },
            { x: tail, y: kick },
            { x: tail, y: sum(kick, sheet) },
            { x: 0, y: sum(rise, sheet) },
            { x: jaw, y: sheet },
          ],
          width,
          STEEL,
        ),
        density: MATERIAL_DENSITIES.steel,
      },
      ...(["cheekLeft", "cheekRight"] as const).map((id) => ({
        id,
        shape: {
          type: "box",
          width: sheet,
          height: sum<Dimension>(rise, sheet),
          depth: tail,
        } as const,
        color: STEEL,
        density: MATERIAL_DENSITIES.steel,
      })),
    ],
    connections: [
      {
        parent: {
          part: "board",
          align: far,
          offset: { z: tail },
          turn: { y: 90 },
        },
        child: { part: "clip" },
      },
      ...([1, -1] as const).map((side) => ({
        parent: {
          part: "board",
          align: far,
          offset: { x: scaled<Dimension>(0.5 * side, width), z: tail },
        },
        child: {
          part: side === 1 ? "cheekLeft" : "cheekRight",
          align: { x: side === 1 ? "min" : "max", y: "min" } as const,
        },
      })),
    ],
    joints: [
      {
        // @todo Waits for the engine to drive a joint by a spring. Then the clip
        //   closes on the paper by itself and holds it; until then the scene
        //   closes it.
        id: "clip",
        kind: "hinge",
        at: {
          part: "board",
          align: far,
          offset: { y: rise, z: tail },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        // The tail goes down until its lower edge lies on the board.
        travel: {
          point: { part: "clip", offset: { x: tail, y: kick } },
          plane: { part: "board", align: { y: "max" } },
        },
        carries: ["clip"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "clipLever",
        kind: "surface",
        at: { part: "clip", offset: { x: tail, y: sum<Dimension>(kick, sheet) } },
      },
      {
        id: "clipJaw",
        kind: "socket",
        at: { part: "clip", offset: { x: jaw } },
      },
    ],
  };
}
