import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { TRACK_COLORS } from "./TRACK_COLORS";

/**
 * The take-off board, its far edge on the origin, and the sand beyond it, both
 * sunk flush with the runway.
 */
export function declareJumpPit(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeJumpPit.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJumpPit.Affordance, Dimension> {
  const colors = { ...TRACK_COLORS.jumpPit, ...params.colors };
  const boardLength = quantity<Dimension>("boardLength");
  const boardWidth = quantity<Dimension>("boardWidth");
  const gap = quantity<Dimension>("gap");
  const width = quantity<Dimension>("width");
  // The sand runs from the gap's far side to the reach.
  const length = difference(quantity<Dimension>("reach"), gap);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "jumpPit",
    name: params.kind === undefined ? "jump pit" : NAMES[params.kind],
    draw,
    parts: [
      {
        id: "board",
        color: colors.board,
        shape: {
          type: "box",
          width: boardLength,
          height: quantity<Dimension>("boardDepth"),
          depth: boardWidth,
        },
      },
      {
        // The sand gives way under a landing and comes back after it, so no
        // hollow stays.
        id: "sand",
        color: colors.sand,
        shape: { type: "box", width, height: quantity<Dimension>("sandDepth"), depth: length },
        ...(params.sand === undefined
          ? {}
          : { yields: { type: "squeeze", ...params.sand } }),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "board", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: null, offset: { z: gap } },
        child: { part: "sand", align: { y: "max", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "board",
        at: { part: "board", align: { y: "max" } },
        width: boardLength,
        depth: boardWidth,
      },
      {
        id: "sand",
        at: { part: "sand", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "soft" },
  };
}

type Dimension = AutoMovieArchetypeJumpPit.Dimension;

const NAMES: Readonly<Record<AutoMovieArchetypeJumpPit.Kind, string>> = {
  longJump: "long jump pit",
  tripleJump: "triple jump pit",
};
