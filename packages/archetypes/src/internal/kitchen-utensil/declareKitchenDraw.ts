import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { KITCHEN_UTENSIL_UNITS } from "./KITCHEN_UTENSIL_UNITS";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Kind = AutoMovieArchetypeKitchenUtensil.Kind;

/**
 * The draw of one utensil kind: its authored dimensions as required limits, the
 * other kinds refused.
 */
export function declareKitchenDraw(props: {
  kind: Kind;
  seed: number | undefined;
  fixed: Partial<Record<Dimension, number>>;
  reasons: Partial<Record<Dimension, string>>;
  constraints?: readonly IAutoMovieModelConstraint<Dimension>[];
}): IAutoMovieModelDraw<Dimension> {
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> =
    authoredLimits(KITCHEN_UTENSIL_UNITS, props.reasons);
  const other = (kind: Kind) => (kind === props.kind ? { limits } : {});
  return {
    family: "kitchenUtensil",
    units: KITCHEN_UTENSIL_UNITS,
    seed: props.seed,
    fixed: props.fixed,
    choices: {
      kind: {
        value: props.kind,
        options: {
          peeler: other("peeler"),
          grater: other("grater"),
          rollingPin: other("rollingPin"),
          spatula: other("spatula"),
          whisk: other("whisk"),
          tongs: other("tongs"),
        },
      },
    },
    constraints: props.constraints,
  };
}
