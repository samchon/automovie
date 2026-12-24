import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { KITCHEN_UTENSIL_UNITS } from "./KITCHEN_UTENSIL_UNITS";

/**
 * The draw of one utensil kind: its authored dimensions as required limits, its
 * open ones by their law or the author's own size, and the other kinds'
 * dimensions reported.
 */
export function declareKitchenDraw(props: {
  kind: Kind;
  seed: number | undefined;
  fixed: Partial<Record<Dimension, number | undefined>>;
  reasons: Partial<Record<Dimension, string>>;
  open?: Readonly<
    Partial<
      Record<
        Dimension,
        readonly [
          law: IAutoMovieModelDeclaration.IArithmetic<Dimension>,
          reason: string,
        ]
      >
    >
  >;
  constraints?: readonly IAutoMovieModelConstraint<Dimension>[];
}): IAutoMovieModelDraw<Dimension> {
  const laws: Partial<
    Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>
  > = {};
  const reasons: Partial<Record<Dimension, string>> = {};
  for (const [key, row] of Object.entries(props.open ?? {})) {
    laws[key as Dimension] = row[0];
    reasons[key as Dimension] = row[1];
  }
  const own: IAutoMovieModelOption<Dimension> = {
    limits: {
      ...authoredLimits(KITCHEN_UTENSIL_UNITS, props.reasons),
      ...statedLimits(props.fixed, KITCHEN_UTENSIL_UNITS, reasons),
    },
    laws: openLaws(props.fixed, laws),
  };
  const other = (kind: Kind): IAutoMovieModelOption<Dimension> =>
    kind === props.kind ? own : {};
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
type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;

type Kind = AutoMovieArchetypeKitchenUtensil.Kind;
