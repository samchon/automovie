import type {
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BAR_BANDS } from "./BAR_BANDS";
import { BAR_FORMS } from "./BAR_FORMS";
import { BAR_REFERENCE } from "./BAR_REFERENCE";
import { BAR_UNITS } from "./BAR_UNITS";
import { BAR_WALLS } from "./BAR_WALLS";
import { declareBar } from "./declareBar";

/** Declare a level bar on two posts or on a wall. */
export function createBarArchetype(
  params: AutoMovieArchetypeBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBar.Affordance, Dimension> {
  const form: AutoMovieArchetypeBar.IForm = params.form ??
    BAR_FORMS[params.kind];
  const published: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    params.form === undefined ? BAR_BANDS[params.kind] : {};
  const walls: Walls | undefined =
    params.form === undefined ? BAR_WALLS[params.kind] : undefined;
  const hung: boolean = form.held === "wall";
  const given: ReadonlySet<string> = new Set([
    ...Object.keys(published),
    ...Object.values(walls ?? {}).flatMap((figures) => Object.keys(figures)),
  ]);
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    mass: authoredLimit("kg", "The bar has a weight."),
  };
  for (const size of SIZES)
    if (!given.has(size))
      limits[size] = authoredLimit("m", `The bar has a ${size}.`);
  if (hung) limits.gap = authoredLimit("m", "A hand passes behind the bar.");
  else limits.post = authoredLimit("m", "The posts have a thickness.");
  return declareBar(
    form,
    params,
    {
      family: "bar",
      units: BAR_UNITS,
      seed,
      fixed: {
        ...params,
        ...(hung
          ? { gap: params.gap ?? BAR_REFERENCE.gap }
          : { post: params.post ?? BAR_REFERENCE.post }),
      },
      limits,
      choices: {
        ...(params.form === undefined
          ? {
              source: specimenChoice<Dimension>(
                params.source,
                published,
                BAR_UNITS,
                undefined,
                {
                  fixes: SIZES.filter(
                    (size) => given.has(size) && published[size] === undefined,
                  ),
                  choices: wallChoice(walls, params.wall),
                },
              ),
            }
          : {}),
        parts: foreignSizes<Dimension>(BAR_UNITS, [
          ...SIZES, "mass", hung ? "gap" : "post",
        ]),
      },
    },
  );
}

type Dimension = AutoMovieArchetypeBar.Dimension;

type Walls = NonNullable<(typeof BAR_WALLS)[AutoMovieArchetypeBar.Kind]>;

/** What every bar has beside what holds it. */
const SIZES = ["height", "diameter", "length"] as const;

/** The walls a bar hangs on; one named for a bar without any is reported. */
function wallChoice(
  walls: Walls | undefined,
  value: AutoMovieArchetypeBar.Wall | undefined,
): Readonly<Record<string, IAutoMovieModelChoice<Dimension>>> {
  if (walls === undefined)
    return value === undefined ? {} : { wall: { value, options: {} } };
  return {
    wall: {
      value,
      options: Object.fromEntries(
        Object.entries(walls).map(([name, figures]) => [name, { figures }]),
      ),
    },
  };
}
