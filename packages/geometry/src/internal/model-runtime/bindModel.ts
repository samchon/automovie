import type {
  AutoMovieModelUnit, IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext,
  IAutoMovieModelAnchor, IAutoMovieModelBend, IAutoMovieModelConnection, IAutoMovieModelDeclaration,
  IAutoMovieModelDraw, IAutoMovieModelElement, IAutoMovieModelEntity, IAutoMovieModelFragment,
  IAutoMovieModelJoint, IAutoMovieModelLine, IAutoMovieModelPhysics, IAutoMovieModelRelation, IAutoMovieModelRepeat,
  IAutoMovieModelSite,
  IAutoMovieModelVehicle, IAutoMovieTransform,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { IModelDraw } from "../model-draw/IModelDraw";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { MODEL_UNIT_EXPONENTS } from "../model-draw/MODEL_UNIT_EXPONENTS";
import { modelArithmetic } from "../model-draw/modelArithmetic";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import { detachModelData } from "./detachModelData";

export function bindModel(
  context: IAutoMovieCompilerQueryContext,
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>,
  scope: readonly IAutoMovieCompilerOwner[],
  draw: IModelDraw | null,
  resolve: (
    input: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>,
    path: readonly (string | number)[],
    id: string,
  ) => IModelDraw,
  issues: ModelIssues,
  mount?: IAutoMovieTransform,
): IModelInput {
  type Path = readonly (string | number)[];
  let unresolved: boolean = false;
  const partIndices: number[] = [];
  const origin = member.field("origin")?.value;
  const entity = member.field("entity")?.value;
  const gear = member.field("runningGear")?.value;
  const correction = member.field("correction")?.value;
  const physics = member.field("physics")?.value;
  if (!mount && member.field("attachment")?.value)
    issues.errors.push(familyFinding("model.bind", "unsupported", ["attachment"], null,
      "The assembly supplies its own placement.", "Mount the attached model independently."));
  return {
    // With no draw only independent forms are visited. Failed inputs never reach assembly.
    ...(draw ?? { dimensions: {}, provenance: { models: {}, units: {}, bands: {}, figures: {} } }),
    id: member.id, name: member.field("name")!.value,
    family: member.field("draw")!.value.family, stands: member.field("stands")?.value ?? false,
    parts: list<IAutoMovieModelElement>("parts", member.field("parts")!.value),
    partIndices,
    repeats: list<IAutoMovieModelRepeat>("repeats", member.field("repeats")?.value),
    bends: list<IAutoMovieModelBend>("bends", member.field("bends")?.value),
    relations: list<IAutoMovieModelRelation>("relations", member.field("relations")?.value),
    sites: list<IAutoMovieModelSite>("sites", member.field("sites")?.value),
    joints: list<IAutoMovieModelJoint>("joints", member.field("joints")?.value),
    connections: list<IAutoMovieModelConnection>("connections", member.field("connections")?.value),
    fragments: list<IAutoMovieModelFragment>("fragments", member.field("fragments")?.value),
    lines: list<IAutoMovieModelLine>("lines", member.field("lines")?.value),
    materials: detachModelData<IModelInput["materials"]>(member.field("materials")?.value ?? []),
    images: detachModelData<IModelInput["images"]>(member.field("images")?.value ?? []),
    physics: physics && active(physics, ["physics"]) ? bind<IAutoMovieModelPhysics>(physics, "physics") : null,
    ...(origin && active(origin, ["origin"]) ? { origin: bind<IAutoMovieModelAnchor>(origin, "origin") } : {}),
    ...(entity && active(entity, ["entity"]) ? { entity: bind<IAutoMovieModelEntity>(entity, "entity") } : {}),
    ...(gear && active(gear, ["runningGear"]) ? { runningGear: bind<IAutoMovieModelVehicle>(gear, "runningGear") } : {}),
    ...(mount && { mount }),
    ...(correction ? { correction } : {}),
  };

  function active(node: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>, path: Path): boolean {
    if (!node.when) return true;
    if (!draw) return false;
    const { axis, option } = node.when;
    if (!Object.hasOwn(draw.provenance.models, axis)) {
      issues.errors.push(familyFinding("model.bind", "reference", [...path, "when", "axis"], axis,
        "Unknown selection.", "Choose an axis in the declared draw."));
      return false;
    }
    return draw.provenance.models[axis] === option;
  }

  function list<Value>(field: string, nodes?: readonly IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.INode<Value, string>
  >[]): Value[];
  function list(field: string, nodes?: readonly IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>[]): unknown[] {
    const result: unknown[] = [];
    for (const [index, node] of (nodes ?? []).entries()) {
      const path: Path = [field, index];
      if (!active(node, path)) continue;
      unresolved = false;
      const value: unknown = visit(node, "", path);
      if (unresolved) {
        if (field === "parts" && "id" in node && typeof node.id === "string") issues.blocked.add(node.id);
        continue;
      }
      if (field === "parts") partIndices.push(index);
      result.push(value);
    }
    return result;
  }

  function bind<Value>(node: IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.INode<Value, string>
  >, field: string): Value;
  function bind(node: unknown, field: string): unknown {
    return visit(node, "", [field]);
  }

  function visit(node: unknown, field: string, path: Path): unknown {
    try {
      return evaluate(node, field, path);
    } catch (error) {
      issues.collect(error, "model.bind", path);
      unresolved = true;
      return undefined;
    }
  }

  function evaluate(node: unknown, field: string, path: Path): unknown {
    // The masonry opening is admitted as one rectangle, including when
    // one of its coordinates cannot enter a finite comparison.
    if (field === "loose" && node && typeof node === "object" &&
      Object.values(node).some((v) => typeof v === "number" && !Number.isFinite(v)))
      issues.fail("model.bind", "range", path, "Expected a finite loose rectangle.");
    if (typeof node === "number" && !Number.isFinite(node))
      issues.fail("model.bind", "range", path, "Expected a finite scalar.");
    if (node === null || typeof node !== "object" || ArrayBuffer.isView(node)) return node;
    // A nested declaration owns its draw and its references. Only its own scope may bind them.
    if (field === "model" && "type" in node && (node.type === "model" || node.type === "supplied-model"))
      return node;
    if (Array.isArray(node)) return node.map((item: unknown, i: number): unknown => visit(item, field, [...path, i]));
    if (expression(node)) {
      const measure: IModelMeasure = modelArithmetic(node, read, path);
      const unit: AutoMovieModelUnit | undefined =
        ["width", "height", "depth", "radius", "diameter", "length", "thickness", "spacing"].includes(field)
          ? "m" : ["angle", "degrees"].includes(field) ? "degrees" : field === "mass" ? "kg"
          : ["count", "segments", "pieces", "opacity", "roughness", "share"].includes(field) ? "" : undefined;
      if (unit !== undefined && measure.unit !== undefined && measure.unit !== unit)
        throw new RangeError(`Unexpected unit for ${field}`);
      if (measure.unit !== undefined && !Object.hasOwn(MODEL_UNIT_EXPONENTS, measure.unit))
        throw new RangeError(`No field takes ${measure.unit}, but ${field} was given it`);
      return measure.value;
    }
    return Object.fromEntries(Object.entries(node).filter(([name]) => field || name !== "when")
      .map(([name, value]) => [name, visit(value, name, [...path, name])]));
  }

  function expression(node: object): node is IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.IArithmetic<string> | IAutoMovieModelDeclaration.IQuantity
  > {
    return ("dimension" in node && typeof node.dimension === "string" &&
      Object.keys(node).every((key: string): boolean => key === "dimension" || key === "model")) ||
      ("operator" in node && "left" in node && "right" in node);
  }

  function read(
    { model, dimension }: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>,
    path: Path,
  ): IModelMeasure {
    if (!model && !draw) throw issues;
    let source: IModelDraw | undefined = model ? undefined : draw ?? undefined;
    if (model && model.target === "model") {
      const chain: readonly IAutoMovieCompilerOwner[] = model.scope ?? [...scope, { type: "model", id: member.id }];
      for (let n: number = chain.length; n >= 0; --n) {
        const target = context.member("model", model.id, chain.slice(0, n));
        if (target) {
          source = resolve(target.field("draw")!.value, path, model.id);
          break;
        }
        if (model.scope) break;
      }
    }
    const value: number | undefined = source?.dimensions[dimension];
    const unit: AutoMovieModelUnit | undefined = source?.provenance.units[dimension];
    if (!source || !Object.hasOwn(source.dimensions, dimension) || value === undefined || unit === undefined)
      return issues.fail("model.bind", "reference", path, `Unavailable dimension ${dimension} on ${model?.id ?? member.id}`, dimension);
    return { value, unit };
  }
}
