import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BAR_BANDS } from "./BAR_BANDS";
import { BAR_GAP } from "./BAR_GAP";
import { BAR_POST } from "./BAR_POST";
import { BAR_UNITS } from "./BAR_UNITS";
import { BAR_WALLS } from "./BAR_WALLS";
import { declareBar } from "./declareBar";

type Dimension = AutoMovieArchetypeBar.Dimension;

/** Declare a high bar, a grab bar or a level rail. */
export function createBarArchetype(
  params: AutoMovieArchetypeBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBar.Affordance, Dimension> {
  const { kind, location, id, source, wall, ...given } = params;
  const option = (
    name: AutoMovieArchetypeBar.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    limits: {
      mass: authoredLimit("kg", "The bar has a weight."),
      ...(name === "grab"
        ? { gap: authoredLimit<Dimension>("m", "A hand passes behind the bar.") }
        : { post: authoredLimit<Dimension>("m", "The posts have a thickness.") }),
      ...(name === "rail"
        ? { length: authoredLimit<Dimension>("m", "The rail has a length.") }
        : {}),
    },
    choices: {
      source: specimenChoice<Dimension>(
        source,
        BAR_BANDS[name],
        BAR_UNITS,
        undefined,
        {
          fixes: name === "grab" ? ["length"] : [],
          choices: walls(name, wall),
        },
      ),
    },
  });

  return declareBar(kind, location, id, {
    family: "bar",
    units: BAR_UNITS,
    seed,
    fixed: {
      ...(kind === "grab" ? { gap: BAR_GAP } : { post: BAR_POST }),
      ...given,
    },
    choices: {
      kind: {
        value: kind,
        options: {
          high: option("high"),
          grab: option("grab"),
          rail: option("rail"),
        },
      },
    },
  });
}

/** The walls a bar of this kind hangs on; one named for a kind without any is reported. */
function walls(
  kind: AutoMovieArchetypeBar.Kind,
  value: AutoMovieArchetypeBar.Wall | undefined,
): Readonly<Record<string, IAutoMovieModelChoice<Dimension>>> {
  const rows = BAR_WALLS[kind];
  if (rows !== undefined)
    return {
      wall: {
        value,
        options: Object.fromEntries(
          Object.entries(rows).map(([name, figures]) => [name, { figures }]),
        ),
      },
    };
  return value === undefined ? {} : { wall: { value, options: {} } };
}
