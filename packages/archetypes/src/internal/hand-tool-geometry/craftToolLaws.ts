import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeCraftTool.Dimension;

/** The details of the parts one craft tool has, each by its estimated share. */
export function craftToolLaws(
  form: AutoMovieArchetypeCraftTool.IForm,
): Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>> {
  return {
    ...(form.end === "hairs"
      ? {
          belly: scaled(1.15, quantity("radius")),
          bellyHeight: scaled(0.35, quantity("tipLength")),
        }
      : {}),
    ...(form.butt === "eye"
      ? {
          flat: scaled(1.4, quantity("radius")),
          eyeWidth: scaled(1, quantity("radius")),
        }
      : form.butt === "plain"
        ? {}
        : { knobChamfer: scaled(0.25, quantity("knobLength")) }),
  };
}
