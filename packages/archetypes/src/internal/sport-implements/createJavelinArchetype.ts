import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { withReference } from "../authored-measures/withReference";
import { JAVELIN_BANDS } from "./JAVELIN_BANDS";
import { JAVELIN_REFERENCE } from "./JAVELIN_REFERENCE";
import { JAVELIN_UNITS } from "./JAVELIN_UNITS";
import { declareJavelin } from "./declareJavelin";

type Dimension = AutoMovieArchetypeJavelin.Dimension;

/** The shaft is thickest at the grip, so no other diameter passes that one. */
const SHARE: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: 1,
  open: "minimum",
  unit: "",
  source: "The shaft is thickest at its grip.",
};

/** Declare a competition javelin, the men's or the women's. */
export function createJavelinArchetype(
  params: AutoMovieArchetypeJavelin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJavelin.Affordance,
  Dimension
> {
  return declareJavelin(
    withReference<Dimension>(
      takeStatedSizes<Dimension>({
        family: "javelin",
        units: JAVELIN_UNITS,
        seed,
        fixed: params,
        limits: { front: SHARE, rear: SHARE },
        constraints: [
          {
            terms: { headEnd: 1, nose: -1 },
            minimum: 0,
            reason: "The head tapers to its tip.",
          },
          {
            terms: { front: 1, headEnd: -1 },
            minimum: 0,
            reason: "The shaft tapers from the grip to the head.",
          },
          {
            terms: { rear: 1, tail: -1 },
            minimum: 0,
            reason: "The shaft tapers from the grip to the tail.",
          },
        ],
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: { bands: JAVELIN_BANDS.men },
              women: { bands: JAVELIN_BANDS.women },
            },
          },
        },
      }),
      JAVELIN_REFERENCE[params.kind],
    ),
    params,
  );
}
