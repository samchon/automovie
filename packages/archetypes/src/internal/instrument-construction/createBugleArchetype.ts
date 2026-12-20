import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { BUGLE_MARCHING_BRASS } from "../percussion-geometry/BUGLE_MARCHING_BRASS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";

/**
 * A bugle lying on its side: two straight runs of tube along `X`, a bell's
 * width apart and joined at both ends, the bell on the lower run's `+X` end and
 * the mouthpiece on the upper run's `-X` end.
 */
export function createBugleArchetype(
  params: AutoMovieArchetypeBugle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBugle.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  type Dimension = AutoMovieArchetypeInstrument.Dimension;
  type Size = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const rim = { operator: "/", left: { dimension: "bell" }, right: 2 } as const;
  const opposite = { operator: "*", left: -1, right: rim } as const;
  const radius: number = params.tube / 2;
  const end = { operator: "/", left: { dimension: "length" }, right: 2 } as const;
  const back = { operator: "*", left: -1, right: end } as const;
  const front = { operator: "-", left: end, right: params.flare } as const;
  function tube(
    id: string,
    radius: Size,
    from: { x: Size; z: Size },
    to: { x: Size; z: Size },
    round?: boolean,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
    return {
      id,
      shape: {
        type: "strut",
        radius,
        from: { part: null, offset: { y: rim, ...from } },
        to: { part: null, offset: { y: rim, ...to } },
        round,
      },
      color: BUGLE_MARCHING_BRASS,
    };
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "bugle",
    draw: {
      family: "instrument",
      units: INSTRUMENT_BUILD_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "bugle", options: INSTRUMENT_OPTIONS } },
    },
    parts: [
      tube(
        "run-lower",
        radius,
        { x: back, z: opposite },
        { x: front, z: opposite },
      ),
      tube("run-upper", radius, { x: back, z: rim }, { x: front, z: rim }),
      // Round ends close each elbow over the ends of the runs.
      tube(
        "bend-back",
        radius,
        { x: back, z: opposite },
        { x: back, z: rim },
        true,
      ),
      tube(
        "bend-front",
        radius,
        { x: front, z: opposite },
        { x: front, z: rim },
        true,
      ),
      tube(
        "bell",
        rim,
        { x: front, z: opposite },
        { x: end, z: opposite },
      ),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "run-upper",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        grip: "power",
      },
      {
        id: "mouthpiece",
        kind: "socket",
        at: {
          part: "run-upper",
          align: { y: "min" },
          offset: { x: -radius },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
          axes: "model",
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "metal" },
  };
}
