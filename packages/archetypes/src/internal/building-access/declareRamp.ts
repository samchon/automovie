import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { RAMP_LANDING } from "./RAMP_LANDING";

type Dimension = AutoMovieArchetypeRamp.Dimension;

/** Height of the slab under every point of its face, metres; picture only. */
const SLAB = 0.01;

/**
 * A slab from the floor line to the crest, a block under its upper half and a
 * landing level with the rise.
 *
 * The slab's two lower front corners stand on the floor itself, so its face runs
 * down to the floor without a step. The block's front edge meets the slab's
 * lower face at the middle of the incline.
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
  /** The slab cut along the run at one of its sides. */
  const section = (side: 1 | -1) => {
    const x = scaled(0.5 * side, width);
    return [
      { x, y: 0, z: 0 },
      {
        x,
        y: 0,
        z: {
          operator: "/",
          left: SLAB,
          right: quantity<Dimension>("slope"),
        },
      },
      { x, y: difference(rise, SLAB), z: run },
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
        id: "support",
        color,
        shape: {
          type: "strut",
          section: { width, depth: scaled(0.5, run) },
          from: { part: null, offset: { z: scaled(0.75, run) } },
          to: {
            part: "incline",
            cast: {
              from: { part: null, offset: { z: scaled(0.5, run) } },
              toward: { x: 0, y: 1, z: 0 },
            },
            axes: "model",
            offset: { z: scaled(0.25, run) },
          },
        },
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
