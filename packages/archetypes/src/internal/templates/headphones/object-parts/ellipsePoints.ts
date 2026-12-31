import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import type { IObjectPart } from "./IObjectPart";

type Measure = IObjectPart.Measure;

/** Named points for a set of elliptical sections or joints, resolved together in one draw. */
export function ellipsePoints(family: string) {
  const bindings: Record<string, Measure> = {};
  const units: Record<string, AutoMovieModelUnit> = {};
  const laws: Record<string, IAutoMovieModelDeclaration.ITriangle> = {};
  return {
    /** Offsets from the centre at an angle on the circle before stretching. */
    at: (name: string, rx: Measure, ry: Measure, angle: Measure) => {
      const x = name + "X";
      const y = name + "Y";
      const horizontal = name + "RadiusX";
      const vertical = name + "RadiusY";
      const bearing = name + "Bearing";
      bindings[horizontal] = rx;
      bindings[vertical] = ry;
      bindings[bearing] = angle;
      units[y] = "m";
      units[x] = "m";
      units[vertical] = "m";
      units[horizontal] = "m";
      units[bearing] = "degrees";
      laws[x] = { type: "projection", length: horizontal, angle: bearing, axis: "along" };
      laws[y] = { type: "projection", length: vertical, angle: bearing, axis: "across" };
      return { x: { dimension: x }, y: { dimension: y } };
    },
    bind: (part: IAutoMoviePartAssembly) => AutoMovieArchetypePart.assemble({
      base: "drawn",
      uses: { drawn: AutoMovieArchetypePart.use(part, { bindings, draw: { family, units, laws } }) },
      joins: {},
      ...forwarded("drawn", part),
    }),
  };
}
