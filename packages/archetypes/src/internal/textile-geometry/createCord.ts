import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { touching } from "../contact-surfaces/touching";
import { CORD_UNITS } from "./CORD_UNITS";

/**
 * A rope or a lace straight on the floor along X, held at either end: its form at
 * rest, which a textile motion bends.
 *
 * @todo The line itself is a stiff bar. When a part can yield as a limp round
 *   line of a measured bending stiffness, as a sheet does, `line` states it and
 *   sags wherever no motion lays it.
 */
export function createCord(
  params: AutoMovieArchetypeCord.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCord.Affordance,
  AutoMovieArchetypeCord.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeCord.Dimension> = {
    family: "cord",
    units: CORD_UNITS,
    seed,
    fixed: {
      length: params.length,
      diameter: params.diameter,
      linearMass: params.linearMass,
    },
    limits: {
      length: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Unstrained end-to-end length.",
      },
      diameter: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Measured line diameter.",
      },
      linearMass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg/m",
        source: "Mass of one metre of line.",
      },
    },
    choices: { model: { value: params.model, options: { rope: {}, lace: {} } } },
  };
  const rope = params.model === "rope";
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const linearMass = { dimension: "linearMass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const first = {
    x: { operator: "*", left: 0.5, right: length },
    y: radius,
  } as const;
  const second = {
    x: { operator: "*", left: -0.5, right: length },
    y: radius,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id,
    name: params.model,
    draw,
    parts: [
      {
        id: "line",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: second },
          to: { part: null, offset: first },
        },
        color: rope ? "#c9a96e" : "#f1f1ee",
      },
    ],
    sites: touching([
      {
        id: "firstEnd",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: first },
        grip: rope ? "power" : "precision",
        aperture: diameter,
      },
      {
        id: "secondEnd",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: second,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        grip: rope ? "power" : "precision",
        aperture: diameter,
      },
    ]),
    physics: {
      massPer: { metre: linearMass, part: "line", along: "x" },
      material: "fabric",
    },
  };
}
