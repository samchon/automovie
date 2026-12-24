import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";

/**
 * The take-off board, its far edge on the origin, and the sand beyond it, both
 * sunk flush with the runway.
 */
export function declareJumpPit(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeJumpPit.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJumpPit.Affordance, Dimension> {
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
    name: `${params.kind === "tripleJump" ? "triple" : "long"} jump pit`,
    draw,
    parts: [
      {
        id: "board",
        color: "#f2f2ee",
        shape: {
          type: "box",
          width: boardLength,
          height: quantity<Dimension>("boardDepth"),
          depth: boardWidth,
        },
      },
      {
        // @todo Waits for the engine to keep the hollow a body leaves in loose
        // filling: `yields` gives way under a load and comes back after it, so
        // no mark of the landing stays in the sand.
        id: "sand",
        color: "#d8c08a",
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
        kind: "surface",
        at: { part: "board", align: { y: "max" } },
        width: boardLength,
        depth: boardWidth,
      },
      {
        id: "sand",
        kind: "surface",
        at: { part: "sand", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "soft" },
  };
}

type Dimension = AutoMovieArchetypeJumpPit.Dimension;
