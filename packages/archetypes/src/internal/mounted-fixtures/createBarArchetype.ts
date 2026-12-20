import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { BAR_BANDS } from "./BAR_BANDS";
import { BAR_UNITS } from "./BAR_UNITS";
import { BAR_WALLS } from "./BAR_WALLS";
import { declareBar } from "./declareBar";

type Dimension = AutoMovieArchetypeBar.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a high bar, a grab bar or a level rail. */
export function createBarArchetype(
  params: AutoMovieArchetypeBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBar.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.height !== undefined) fixed.height = params.height;
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.length !== undefined) fixed.length = params.length;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const option = (
    kind: AutoMovieArchetypeBar.Kind,
  ): IAutoMovieModelOption<Dimension> => {
    const walls = BAR_WALLS[kind];
    const choices: Record<
      string,
      {
        value: string | undefined;
        options: Record<string, { figures: Readonly<Partial<Record<Dimension, number>>> }>;
      }
    > = {};
    if (walls !== undefined) {
      choices.wall = {
        value: params.wall ?? (seed === undefined ? "rear" : undefined),
        options: Object.fromEntries(
          Object.entries(walls).map(([wall, figures]) => [wall, { figures }]),
        ),
      };
    } else if (params.wall !== undefined) {
      choices.wall = { value: params.wall, options: {} };
    }
    const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
      mass: positiveLimit("kg", `Author-supplied ${kind} bar mass`),
    };
    if (kind === "rail") {
      limits.length = positiveLimit("m", "Author-supplied rail length");
    }
    return {
      bands: BAR_BANDS[kind],
      limits,
      ...(Object.keys(choices).length > 0 ? { choices } : {}),
    };
  };

  return declareBar(
    params.kind,
    params.location,
    params.id,
    {
      family: "bar",
      units: BAR_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: params.kind,
          options: {
            high: option("high"),
            grab: option("grab"),
            rail: option("rail"),
          },
        },
      },
    },
  );
}
