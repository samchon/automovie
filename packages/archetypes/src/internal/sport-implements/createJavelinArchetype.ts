import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { JAVELIN_BANDS } from "./JAVELIN_BANDS";
import { JAVELIN_REFERENCE } from "./JAVELIN_REFERENCE";
import { JAVELIN_SHAPE } from "./JAVELIN_SHAPE";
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
      {
        family: "javelin",
        units: JAVELIN_UNITS,
        seed,
        fixed: params,
        bands: params.kind === undefined ? {} : JAVELIN_BANDS[params.kind],
        limits: {
          ...authoredLimits<Dimension>(JAVELIN_UNITS, {
            length: "The javelin has a length.",
            diameter: "The shaft has a thickness.",
            balance: "The javelin balances behind its point.",
            mass: "Weigh the javelin.",
            cordWidth: "The hand grips the cord.",
          }),
          front: SHARE,
          rear: SHARE,
        },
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
      },
      params.kind === undefined ? JAVELIN_SHAPE : JAVELIN_REFERENCE[params.kind],
    ),
    params,
  );
}
