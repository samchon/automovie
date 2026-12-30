import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IStandingBodies } from "../IStandingBodies";
import { roundRod } from "../roundRod";
import { standingRow } from "../standingRow";
import { EASED_ROD } from "./EASED_ROD";
import type { IPartSolid } from "./IPartSolid";
import { MATERIAL_FINISH } from "./MATERIAL_FINISH";
import type { PartMeasure } from "./PartMeasure";

/** Round rods along local +Y, repeated across the frame of their mount. */
export function rodRow(input: {
  readonly name: string;
  readonly material: IPartSolid["material"];
  readonly radius: PartMeasure;
  readonly length: PartMeasure;
  readonly span: PartMeasure;
  readonly along?: "x" | "z";
  readonly pitch: PartMeasure;
  readonly count?: PartMeasure;
  readonly space: "around" | "between" | "start";
  readonly weight: IAutoMoviePartLeaf.Weight;
  readonly color?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly grip?: IStandingBodies.ISite;
}): IAutoMoviePartAssembly {
  const { name, material, radius, length, span, pitch, count, space, weight, color, drawing, grip } = input;
  const course: NonNullable<IAutoMoviePartUse["course"]> = {
    shape: { type: "line", along: input.along ?? "x", align: "min", length: span, space },
    ...(count === undefined ? { spacing: { most: pitch } } : { count }),
    first: 0,
  };
  return standingRow("body", name, course, {
    shape: roundRod(length, radius, radius, 0),
    material,
    ...MATERIAL_FINISH[material],
    ...(color === undefined ? {} : { color }),
    weight,
  }, drawing ?? (weight.type === "drawing" ? undefined : EASED_ROD), grip);
}
