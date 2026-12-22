import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { RAMP_LANDING } from "./RAMP_LANDING";

type Dimension = AutoMovieArchetypeRamp.Dimension;

/**
 * A solid wedge from the floor line to the crest and a landing level with the
 * rise.
 *
 * The wedge's lower front edge is the floor line itself, so its face runs down to
 * the floor without a step.
 */
export function declareRamp(
  params: AutoMovieArchetypeRamp.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRamp.Affordance, Dimension> {
  const { id = "ramp", location } = params;
  const rise = quantity<Dimension>("rise");
  const width = quantity<Dimension>("width");
  const run = quantity<Dimension>("run");
  const length = quantity<Dimension>("length");
  const color: string = "#b9b4a8";
  /** The wedge cut along the run at one of its sides. */
  const section = (side: 1 | -1) => {
    const x = scaled(0.5 * side, width);
    return [
      { x, y: 0, z: 0 },
      { x, y: 0, z: run },
      { x, y: rise, z: run },
    ] as const;
  };
  return {
    type: "model",
    id,
    location,
    name: "ramp",
    draw,
    parts: [
      {
        id: "incline",
        color,
        shape: { type: "loft", outer: [section(-1), section(1)] },
      },
      {
        id: "landing",
        color,
        shape: { type: "box", width, height: rise, depth: RAMP_LANDING },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: run } },
        child: { part: "landing", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "slope",
        kind: "surface",
        at: {
          part: "incline",
          offset: { y: scaled(0.5, rise), z: scaled(0.5, run) },
          facing: {
            out: { x: 0, y: run, z: scaled(-1, rise) },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        width,
        depth: length,
      },
      {
        id: "top",
        kind: "ledge",
        at: {
          part: "landing",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length: width,
      },
      {
        id: "landing",
        kind: "surface",
        at: { part: "landing", align: { y: "max" } },
        width,
        depth: RAMP_LANDING,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
