import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { scaled } from "../authored-measures/scaled";
import { rodPart } from "../device-parts/rodPart";
import { NEMATODE_BUILD } from "./NEMATODE_BUILD";
import { NEMATODE_COLORS } from "./NEMATODE_COLORS";
import { NEMATODE_UNITS } from "./NEMATODE_UNITS";

/** A straight chain of round links, each lying on the floor. */
export function createNematodeArchetype(
  params: AutoMovieArchetypeNematode.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeNematode.Affordance, Dimension> {
  const { location, id, build, colors, ...fixed } = params;
  const { taper, bend } = { ...NEMATODE_BUILD, ...build };
  const { body } = { ...NEMATODE_COLORS, ...colors };
  const diameter = { dimension: "diameter" } as const;
  const step = {
    operator: "/",
    left: { dimension: "length" },
    right: taper.length,
  } as const;
  const radiusOf = (share: number) => scaled<Dimension>(0.5 * share, diameter);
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
          terms: { length: 1, diameter: -taper.length },
          minimum: 0,
          reason: "A link is longer than it is thick.",
        },
      ],
    },
    parts: taper.map((share, index) =>
      rodPart<Dimension>(
        `link${index + 1}`,
        radiusOf(share),
        { y: radiusOf(share), z: scaled(-index, step) },
        { y: radiusOf(share), z: scaled(-(index + 1), step) },
        body,
        false,
      ),
    ),
    joints: taper.slice(1).map(
      (share, index) =>
        ({
          id: `segment${index + 1}`,
          kind: "hinge",
          at: {
            part: null,
            offset: {
              y: radiusOf(share),
              z: scaled<Dimension>(-(index + 1), step),
            },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: 0, y: 0, z: -1 },
            },
          },
          travel: bend,
          reverse: bend,
          carries: [`link${index + 2}`],
          rides: index === 0 ? null : (`segment${index}` as const),
        }) as const,
    ),
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}

type Dimension = AutoMovieArchetypeNematode.Dimension;
