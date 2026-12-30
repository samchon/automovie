import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { pickSizes } from "../authored-measures/pickSizes";
import { FIRE_HYDRANT_OUTLETS } from "./FIRE_HYDRANT_OUTLETS";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "./StreetFixtureDimension";
import { declareFireHydrant } from "./declareFireHydrant";

/** Declare a fire hydrant with the outlets it has, whose sizes alone it draws. */
export function createFireHydrantArchetype(
  params: AutoMovieArchetypeFireHydrant.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFireHydrant.Affordance, Dimension> {
  const outlets: readonly AutoMovieArchetypeFireHydrant.Outlet[] =
    params.outlets ?? OUTLETS;
  const measures = outlets.map((outlet) => FIRE_HYDRANT_OUTLETS[outlet]);
  const own: readonly Dimension[] = [
    "height",
    "diameter",
    "nut",
    "nutHeight",
    "nutTurn",
    "mass",
    ...(outlets.length === 0 ? [] : (["nozzleHeight"] as const)),
    ...new Set(measures.flatMap(({ bore, reach }) => [bore, reach])),
  ];
  // Two outlets of one size keep one row.
  const rows: ReadonlyMap<string, IAutoMovieModelConstraint<Dimension>> = new Map(
    measures.map(({ reach, reason }) => [
      reason,
      {
        terms: { [reach]: 1, diameter: -0.5 },
        minimum: 0,
        open: "minimum",
        reason,
      },
    ]),
  );
  return declareFireHydrant(
    {
      family: "streetFixture",
      units: STREET_FIXTURE_UNITS,
      seed,
      fixed: pickSizes<Dimension, number>(params, Object.keys(STREET_FIXTURE_UNITS) as Dimension[]),
      bands: pickSizes(STREET_FIXTURE_BANDS.hydrant, own),
      limits: {
        mass: authoredLimit("kg", "The fixture has a mass."),
        diameter: authoredLimit("m", "The fixture has this length."),
        nutHeight: {
          ...OPEN,
          unit: "m",
          source: "The operating nut has a height.",
        },
        nutTurn: {
          ...OPEN,
          unit: "degrees",
          source: "The operating nut turns so far from shut to open.",
        },
      },
      constraints: [...rows.values()],
      choices: { parts: foreignSizes(STREET_FIXTURE_UNITS, own) },
    },
    outlets,
    params,
  );
}
type Dimension = StreetFixtureDimension;

/** The outlets of a hydrant whose author names none. */
const OUTLETS: readonly AutoMovieArchetypeFireHydrant.Outlet[] = [
  "pumper",
  "hoseLeft",
  "hoseRight",
];

/** A measure that nothing replaces where its author states none. */
const OPEN = { minimum: 0, maximum: null, open: "minimum" } as const;
