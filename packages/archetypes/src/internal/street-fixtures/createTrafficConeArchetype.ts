import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "./StreetFixtureDimension";
import { declareTrafficCone } from "./declareTrafficCone";

/** Declare a traffic cone. */
export function createTrafficConeArchetype(
  params: AutoMovieArchetypeTrafficCone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTrafficCone.Affordance, Dimension> {
  const length = authoredLimit<Dimension>("m", "The fixture has this length.");
  // The lowest edge of the author's collars.
  const last: AutoMovieArchetypeTrafficCone.ICollar | undefined = params.collars?.at(
    -1,
  );
  return declareTrafficCone(
    {
      family: "streetFixture",
      units: STREET_FIXTURE_UNITS,
      seed,
      fixed: {
        ...pickSizes<Dimension, number>(params, Object.keys(STREET_FIXTURE_UNITS) as Dimension[]),
        wall: params.wall ?? WALL,
      },
      limits: {
        baseHeight: { ...length, maximum: "height", open: "both" },
        wall: length,
      },
      constraints: [
        {
          terms: { tip: 0.5, wall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The cone stays open inside up to its tip.",
        },
        ...(last === undefined
          ? []
          : [
              {
                terms: { height: 1, baseHeight: -1 },
                minimum: { operator: "+" as const, left: last.below, right: last.height },
                reason: "The collars lie on the cone.",
              },
            ]),
      ],
      choices: {
        parts: foreignSizes(STREET_FIXTURE_UNITS, [...READ, "baseHeight", "wall"]),
        source: specimenChoice<Dimension>(
          params.source,
          {},
          STREET_FIXTURE_UNITS,
          {
            foot: { ...length, maximum: "base" },
            tip: { ...length, maximum: "foot", open: "both" },
          },
          {
            fixes: READ,
            choices: { model: { value: params.model, options: STREET_FIXTURE_MODELS.trafficCone } },
          },
        ),
      },
    },
    params,
  );
}
type Dimension = StreetFixtureDimension;

/** What a read cone fixes and a measured one states. */
const READ: readonly Dimension[] = ["height", "base", "foot", "tip", "mass"];

/** The estimated wall of a cone whose author states none, metres. */
const WALL: number = 0.004;
