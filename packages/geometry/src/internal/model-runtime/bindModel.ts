import type {
  AutoMovieModelUnit, IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext,
  IAutoMovieModelAnchor, IAutoMovieModelConnection, IAutoMovieModelDeclaration,
  IAutoMovieModelDraw, IAutoMovieModelElement, IAutoMovieModelEntity, IAutoMovieModelFragment,
  IAutoMovieModelJoint, IAutoMovieModelLine, IAutoMovieModelPhysics, IAutoMovieModelSite,
  IAutoMovieModelVehicle,
} from "@automovie/interface";

import type { IModelDraw } from "../model-draw/IModelDraw";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { modelArithmetic } from "../model-draw/modelArithmetic";
import type { IModelInput } from "./IModelInput";
import { detachModelData } from "./detachModelData";

export function bindModel(
  context: IAutoMovieCompilerQueryContext,
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>,
  scope: readonly IAutoMovieCompilerOwner[],
  draw: IModelDraw,
  resolve: (input: IAutoMovieModelDraw) => IModelDraw,
): IModelInput {
  const origin = member.field("origin")?.value;
  const entity = member.field("entity")?.value;
  const gear = member.field("runningGear")?.value;
  const correction = member.field("correction")?.value;
  const physics = member.field("physics")?.value;
  if (member.field("attachment")?.value || member.field("bends")?.value?.length ||
    member.field("repeats")?.value?.length)
    throw new RangeError("Unresolved attachment, bend or repeated course");
  return {
    ...draw, id: member.id, name: member.field("name")!.value,
    family: member.field("draw")!.value.family, stands: member.field("stands")?.value ?? false,
    parts: list<IAutoMovieModelElement>(member.field("parts")!.value),
    sites: list<IAutoMovieModelSite>(member.field("sites")?.value),
    joints: list<IAutoMovieModelJoint>(member.field("joints")?.value),
    connections: list<IAutoMovieModelConnection>(member.field("connections")?.value),
    fragments: list<IAutoMovieModelFragment>(member.field("fragments")?.value),
    lines: list<IAutoMovieModelLine>(member.field("lines")?.value),
    materials: detachModelData<IModelInput["materials"]>(member.field("materials")?.value ?? []),
    images: detachModelData<IModelInput["images"]>(member.field("images")?.value ?? []),
    physics: physics && active(physics) ? bind<IAutoMovieModelPhysics>(physics) : null,
    ...(origin && active(origin) ? { origin: bind<IAutoMovieModelAnchor>(origin) } : {}),
    ...(entity && active(entity) ? { entity: bind<IAutoMovieModelEntity>(entity) } : {}),
    ...(gear && active(gear) ? { runningGear: bind<IAutoMovieModelVehicle>(gear) } : {}),
    ...(correction ? { correction } : {}),
  };

  function active(node: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>): boolean {
    if (!node.when) return true;
    const { axis, option } = node.when;
    if (!Object.hasOwn(draw.provenance.models, axis)) throw new RangeError(`Unknown selection ${axis}`);
    return draw.provenance.models[axis] === option;
  }

  function list<Value>(nodes?: readonly IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.INode<Value, string>
  >[]): Value[];
  function list(nodes?: readonly IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>[]): unknown[] {
    const result: unknown[] = [];
    for (const node of nodes ?? []) if (active(node)) result.push(visit(node, ""));
    return result;
  }

  function bind<Value>(node: IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.INode<Value, string>
  >): Value;
  function bind(node: unknown): unknown {
    return visit(node, "");
  }

  function visit(node: unknown, field: string): unknown {
    if (node === null || typeof node !== "object" || ArrayBuffer.isView(node)) return node;
    if (Array.isArray(node)) return node.map((item: unknown): unknown => visit(item, field));
    if (expression(node)) {
      const measure: IModelMeasure = modelArithmetic(node, read);
      const unit: AutoMovieModelUnit | undefined =
        ["width", "height", "depth", "radius", "diameter", "length", "thickness", "spacing"].includes(field)
          ? "m" : ["angle", "degrees"].includes(field) ? "degrees" : field === "mass" ? "kg"
          : ["count", "segments", "pieces", "opacity", "roughness", "share"].includes(field) ? "" : undefined;
      if (unit !== undefined && measure.unit !== undefined && measure.unit !== unit)
        throw new RangeError(`Unexpected unit for ${field}`);
      return measure.value;
    }
    return Object.fromEntries(Object.entries(node).filter(([name]) => field || name !== "when")
      .map(([name, value]) => [name, visit(value, name)]));
  }

  function expression(node: object): node is IAutoMovieModelDeclaration.IArithmetic<string> |
    IAutoMovieModelDeclaration.IQuantity {
    return ("dimension" in node && typeof node.dimension === "string" &&
      Object.keys(node).every((key: string): boolean => key === "dimension" || key === "model")) ||
      ("operator" in node && "left" in node && "right" in node);
  }

  function read({ model, dimension }: IAutoMovieModelDeclaration.IQuantity): IModelMeasure {
    let source: IModelDraw | undefined = model ? undefined : draw;
    if (model && model.target === "model") {
      const chain: readonly IAutoMovieCompilerOwner[] = model.scope ?? [...scope, { type: "model", id: member.id }];
      for (let n: number = chain.length; n >= 0; --n) {
        const target = context.member("model", model.id, chain.slice(0, n));
        if (target) {
          source = resolve(target.field("draw")!.value);
          break;
        }
        if (model.scope) break;
      }
    }
    const value: number | undefined = source?.dimensions[dimension];
    const unit: AutoMovieModelUnit | undefined = source?.provenance.units[dimension];
    if (!source || !Object.hasOwn(source.dimensions, dimension) || value === undefined || unit === undefined)
      throw new RangeError(`Unavailable dimension ${dimension} on ${model?.id ?? member.id}`);
    return { value, unit };
  }
}
