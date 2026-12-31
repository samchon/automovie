import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentRing,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { familyFinding } from "../family/familyFinding";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { evaluatePartExpression } from "../part-model/evaluatePartExpression";

/** Bind selected ring declarations to the same dimensional environment as their carrier. */
export function readPartRings(
  declarations: IAutoMoviePartAssembly["wearerRings"],
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  faces?: number,
  section?: string,
): IAutoMovieResult<Readonly<Record<string, IAutoMovieGarmentRing>>,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const measures = new Map<object, IModelMeasure>();
  const rings = new Map<string, IAutoMovieGarmentRing>();
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const names = section === undefined ? Object.keys(declarations ?? {}) : [section];
  for (const name of names) {
    const input = declarations && Object.hasOwn(declarations, name) ? declarations[name] : undefined;
    const path = ["root", "part", "wearerRings", name];
    if (!input) {
      errors.push(familyFinding("partModel.wearer", "reference", path, name,
        "The wearer has no ring of this name.", "Declare a ring on the selected assembly."));
      continue;
    }
    const before = errors.length;
    function read(
      expression: IAutoMovieModelDeclaration.IExpression<string>,
      unit: string, ...field: (string | number)[]
    ): number {
      try {
        const value = evaluatePartExpression(expression, values, units, unit, measures);
        // A symbolic coordinate can overflow before projection onto the section plane.
        if (overflowsBinary64(value)) throw new RangeError("The ring expression overflowed.");
        return value;
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        errors.push(familyFinding("partModel.wearer", "range", [...path, ...field],
          null, error.message, "Use a finite expression in the field's unit."));
        return 0;
      }
    }
    function vector(
      p: IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>,
      unit: string, ...field: (string | number)[]
    ): IAutoMovieVector3 {
      return { x: read(p.x, unit, ...field, "x"), y: read(p.y, unit, ...field, "y"), z: read(p.z, unit, ...field, "z") };
    }
    const points = input.points.map((p, i) => vector(p, "m", "points", i));
    const line = input.line.map((p, i) => vector(p, "m", "line", i));
    const front = vector(input.front, "", "front");
    const carriers = faces === undefined ? undefined : input.faces?.map((face, i) => {
      const value = read(face, "", "faces", i);
      if (!Number.isInteger(value) || value < 0 || value >= faces)
        errors.push(familyFinding("partModel.wearer", "reference", [...path, "faces", i], value,
          "The carrier triangle is missing.", "Use a face of the original surface."));
      return value;
    });
    if (errors.length !== before) continue;
    if (points.length < 3 || line.length < 2 ||
        !AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(
          AutoMovieGeometryVector3.subtract(line[line.length - 1]!, line[0]!), front))) {
      errors.push(familyFinding("partModel.wearer", "range", path, name,
        "The ring has no directed transverse section.", "Supply three points, an axis and a transverse front."));
      continue;
    }
    rings.set(name, { points, line, front, ...(carriers && { faces: carriers }) });
  }
  return errors.length ? { success: false, errors, value: null }
    : { success: true, value: Object.fromEntries(rings) };
}
