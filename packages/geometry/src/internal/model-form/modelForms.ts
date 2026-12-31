import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelPoint,
  IAutoMovieModelReader,
  IAutoMovieModelShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { patternForms } from "../model-pattern/patternForms";
import type { IGrowthEnvelope } from "../model-vegetation/IGrowthEnvelope";
import { bladeForm } from "../model-vegetation/bladeForm";
import { growthEnvelope } from "../model-vegetation/growthEnvelope";
import { growthForm } from "../model-vegetation/growthForm";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import type { IPreparedPatternInput } from "./IPreparedPatternInput";
import { convexForm } from "./convexForm";
import { coursedForms } from "./coursedForms";
import { extrudedForms } from "./extrudedForms";
import { linearForms } from "./linearForms";
import { loftForms } from "./loftForms";
import { meshForm } from "./meshForm";
import { netForm } from "./netForm";
import { ovalForm } from "./ovalForm";
import { primitiveForm } from "./primitiveForm";
import { radialForms } from "./radialForms";
import { roundedBox } from "./roundedBox";
import { stoneForm } from "./stoneForm";

/** Build the forms of one shape, beside what of its statement could not be followed. */
export function modelForms(
  input: {
    readonly shape: IAutoMovieModelShape;
    readonly physical: boolean;
  },
  nestedForms?: (input: {
    readonly shape: IAutoMovieModelShape;
    readonly physical: boolean;
  }) => IAutoMovieResult<readonly IModelForm[], Finding, readonly IModelForm[] | null>,
): IAutoMovieResult<readonly IModelForm[], Finding, readonly IModelForm[] | null> {
  const { shape, physical } = input;
  const told: Finding[] = [];
  const tell = (
    field: string | readonly (string | number)[], reason: string, value: number | null = null,
  ): void => {
    told.push(
      familyFinding(
        "model.form",
        "range",
        typeof field === "string" ? [field] : field,
        value,
        reason,
        "Correct this field of the form.",
      ),
    );
  };
  const drawn = (value: readonly IModelForm[]): ReturnType<typeof modelForms> =>
    told.length
      ? { success: false, value: value.length ? value : null, errors: told }
      : { success: true, value };
  if (shape.type === "box" || shape.type === "cone" || shape.type === "sphere" ||
    shape.type === "capsule" || shape.type === "cylinder") {
    const errors: IAutoMovieCompilerRegistry.IRelative<"range">[] = [];
    for (const name of ["width", "height", "depth", "radius"] as const) {
      if (!(name in shape)) continue;
      const value: unknown = Reflect.get(shape, name);
      if (typeof value !== "number" || value <= 0)
        errors.push(familyFinding("model.form", "range", [name], null,
          `Expected a positive ${name}.`, "Supply a positive measurement in metres."));
    }
    if (errors.length) return { success: false, value: null, errors };
  }
  try {
    switch (shape.type) {
      case "box": {
        if (!shape.edge)
          return { success: true, value: [primitiveForm(shape)] };
        const { edge, ...box } = shape;
        if (
          edge.radius > 0 &&
          2 * edge.radius < Math.min(box.width, box.height, box.depth)
        )
          return { success: true, value: [roundedBox(box, edge)] };
        tell(
          "edge",
          "The radius of an edge is above 0 and less than half of the least side. The edges stay sharp.",
        );
        return drawn([primitiveForm(box)]);
      }
      case "sphere":
      case "capsule":
      case "cylinder":
      case "cone":
        return { success: true, value: [primitiveForm(shape)] };
      case "mesh":
      case "sheet":
      case "revolution":
        return drawn([meshForm(shape, physical ? tell : undefined, tell)]);
      case "blade":
        if (shape.fuller) {
          const { width, depth } = shape.fuller;
          if (width <= 0 || width >= 1)
            tell(["fuller", "width"], "The width fraction must be between zero and one.", width);
          if (depth <= 0)
            tell(["fuller", "depth"], "The recess needs a positive depth.", depth);
          if (told.length) return drawn([]);
        }
        return { success: true, value: [bladeForm(shape)] };
      case "oval":
        return { success: true, value: [ovalForm(shape)] };
      case "stone":
        return drawn([stoneForm(shape, tell)]);
      case "path":
        if (shape.bendRadius !== undefined && shape.bendRadius <= 0) {
          tell("bendRadius", "A bend needs a positive radius.", shape.bendRadius);
          return drawn([]);
        }
        return { success: true, value: linearForms(shape) };
      case "bar":
      case "strut":
      case "plate":
        return { success: true, value: linearForms(shape) };
      case "tube":
      case "ring":
      case "torus":
      case "ellipsoid":
      case "dome":
        return drawn(radialForms(shape, tell));
      case "convex":
        return { success: true, value: [convexForm(
        shape.points.map((p: IAutoMovieModelPoint): IAutoMovieVector3 => {
          if ("part" in p)
            throw new RangeError("Resolve all convex hull anchors before construction");
          return p;
        }),
      )] };
      case "extrusion":
        if (shape.weight)
          throw new RangeError("Find the size of a weighed extrusion before its construction");
        if (shape.edge && shape.course)
          tell("edge", "Only the ends of a straight extrusion round off. The edges stay sharp.");
        return shape.course && shape.depth === undefined
          ? drawn(coursedForms(shape, shape.course, tell))
          : drawn(extrudedForms(shape, tell));
      case "loft":
        return drawn(loftForms(shape, tell));
      case "pattern": {
        const prepared: IPreparedPatternInput = input;
        const buildChild = nestedForms ?? modelForms;
        const grows = (_field: string, reason: string): void => tell(
          "rule",
          reason,
        );
        const envelope: IGrowthEnvelope | undefined = shape.rule.type === "growth" && shape.rule.within
          ? growthEnvelope(
              shape.rule.within,
              prepared.withinForms ?? buildChild({ shape: shape.rule.within.shape, physical: false }),
              grows,
            )
          : undefined;
        if (!("element" in shape)) {
          const { rule } = shape;
          if (rule.type === "strings")
            return drawn([netForm(rule, (reason) => tell("rule", reason))]);
          if (physical) told.push(familyFinding("model.form", "unsupported", ["rule"], rule.type,
            "Limbs without an element are a drawing and need an independent collider",
            "Mark the part as drawn and give the model a part that takes its loads."));
          return drawn([growthForm(rule, grows, envelope)]);
        }
        const element: ReturnType<typeof modelForms> = prepared.elementForms ?? buildChild({
          shape: shape.element,
          physical,
        });
        if (!element.success) told.push(...element.errors.map((item): Finding =>
          ({ ...item, via: [{ segments: ["element"] }, ...(item.via ?? [])] })));
        return element.value
          ? drawn(patternForms(shape, physical, element.value, grows, envelope))
          : { success: false, value: null, errors: told };
      }
      case "assembly":
      case "drape":
      case "skin":
      case "strap":
        return {
          success: false,
          value: null,
          errors: [
            familyFinding(
              "model.form",
              "unsupported",
              ["type"],
              shape.type,
              "This form has no independent verified material construction.",
              "Supply its resolved drawing and physical cells separately.",
            ),
          ],
        };
    }
  } catch (error) {
    if (error instanceof FormFailure)
      return { success: false, value: null, errors: [...told, ...error.errors] };
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        ...told,
        familyFinding(
          "model.form",
          "range",
          [],
          shape.type,
          error.message,
          "Correct the dimensions, topology or placement of this form.",
        ),
      ],
    };
  }
}

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
