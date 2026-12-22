import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { rodPart } from "../device-parts/rodPart";
import { scaled } from "../authored-measures/scaled";
import { NEMATODE_UNITS } from "./NEMATODE_UNITS";

type Dimension = AutoMovieArchetypeNematode.Dimension;

/** Each link's thickness from head to tail, as an authored share of the most. */
const TAPER: readonly number[] = [
  0.55, 0.8, 0.95, 1, 1, 1, 1, 1, 0.95, 0.85, 0.65, 0.35,
];

/** Authored bend of each hinge to either side, degrees. */
const BEND: number = 60;

const PALE: string = "#d9b8a4";

/** A straight chain of round links, thin at both ends. */
export function createNematodeArchetype(
  params: AutoMovieArchetypeNematode.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeNematode.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const step = {
    operator: "/",
    left: length,
    right: TAPER.length,
  } as const;
  const axis = scaled<Dimension>(0.5, diameter);
  return {
    type: "model",
    location,
    id: id ?? "nematode",
    name: "nematode",
    draw: {
      family: "nematode",
      units: NEMATODE_UNITS,
      seed,
      fixed,
      limits: authoredLimits(NEMATODE_UNITS, {
        length: "The worm is long.",
        diameter: "The worm is round.",
        mass: "The worm weighs something.",
      }),
      constraints: [
        {
          terms: { length: 1, diameter: -12 },
          minimum: 0,
          reason: "A link is longer than it is thick.",
        },
      ],
    },
    parts: TAPER.map((share, index) =>
      rodPart<Dimension>(
        `link${index + 1}`,
        scaled(0.5 * share, diameter),
        { y: axis, z: scaled(-index, step) },
        { y: axis, z: scaled(-(index + 1), step) },
        PALE,
        false,
      ),
    ),
    joints: TAPER.slice(1).map(
      (_, index) =>
        ({
          id: `segment${index + 1}`,
          kind: "hinge",
          at: {
            part: null,
            offset: { y: axis, z: scaled<Dimension>(-(index + 1), step) },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: 0, y: 0, z: -1 },
            },
          },
          travel: BEND,
          reverse: BEND,
          carries: [`link${index + 2}`],
          rides: index === 0 ? null : (`segment${index}` as const),
        }) as const,
    ),
    entity: { effectors: [] },
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
