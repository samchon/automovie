import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelAnchor,
  IAutoMovieModelBend,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelEquation,
  IAutoMovieModelFit,
  IAutoMovieModelForming,
  IAutoMovieModelFragment,
  IAutoMovieModelJoint,
  IAutoMovieModelLight,
  IAutoMovieModelLine,
  IAutoMovieModelMirror,
  IAutoMovieModelOutput,
  IAutoMovieModelPhysics,
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
  IAutoMovieModelRig,
  IAutoMovieModelSite,
  IAutoMovieModelUnknown,
  IAutoMovieTransform,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { holdsChoice } from "../family/holdsChoice";
import type { IModelDraw } from "../model-draw/IModelDraw";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { MODEL_UNIT_EXPONENTS } from "../model-draw/MODEL_UNIT_EXPONENTS";
import { modelArithmetic } from "../model-draw/modelArithmetic";
import type { IModelField } from "../model-fields/IModelField";
import { MODEL_ANCHOR_FIELD } from "../model-fields/MODEL_ANCHOR_FIELD";
import { MODEL_BEND_FIELD } from "../model-fields/MODEL_BEND_FIELD";
import { MODEL_CONNECTION_FIELD } from "../model-fields/MODEL_CONNECTION_FIELD";
import { MODEL_DRAWING_FIELD } from "../model-fields/MODEL_DRAWING_FIELD";
import { MODEL_ELEMENT_FIELD } from "../model-fields/MODEL_ELEMENT_FIELD";
import { MODEL_EQUATION_FIELD } from "../model-fields/MODEL_EQUATION_FIELD";
import { MODEL_FINISH_FIELD } from "../model-fields/MODEL_FINISH_FIELD";
import { MODEL_FIT_FIELD } from "../model-fields/MODEL_FIT_FIELD";
import { MODEL_FORMING_FIELD } from "../model-fields/MODEL_FORMING_FIELD";
import { MODEL_FRAGMENT_FIELD } from "../model-fields/MODEL_FRAGMENT_FIELD";
import { MODEL_JOINT_FIELD } from "../model-fields/MODEL_JOINT_FIELD";
import { MODEL_LIGHT_FIELD } from "../model-fields/MODEL_LIGHT_FIELD";
import { MODEL_LINE_FIELD } from "../model-fields/MODEL_LINE_FIELD";
import { MODEL_MIRROR_FIELD } from "../model-fields/MODEL_MIRROR_FIELD";
import { MODEL_PLACE } from "../model-fields/MODEL_PLACE";
import { MODEL_OUTPUT_FIELD } from "../model-fields/MODEL_OUTPUT_FIELD";
import { MODEL_PHYSICS_FIELD } from "../model-fields/MODEL_PHYSICS_FIELD";
import { MODEL_RELATION_FIELD } from "../model-fields/MODEL_RELATION_FIELD";
import { MODEL_REPEAT_FIELD } from "../model-fields/MODEL_REPEAT_FIELD";
import { MODEL_SITE_FIELD } from "../model-fields/MODEL_SITE_FIELD";
import { MODEL_UNKNOWN_FIELD } from "../model-fields/MODEL_UNKNOWN_FIELD";
import type { ModelField } from "../model-fields/ModelField";
import { modelFieldsOf } from "../model-fields/modelFieldsOf";
import { readModelField } from "../model-fields/readModelField";
import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { pathNode } from "../path-tree/pathNode";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import { detachModelData } from "./detachModelData";
import { expandModelGroups } from "./expandModelGroups";

// Only the symmetry values within a rig have per-coordinate draw conditions.
const PLAIN = { record: "plain" } as const;
const SYMMETRY_VALUES = { list: PLAIN };
const RIG = {
  ...PLAIN,
  fields: { symmetries: { list: { ...PLAIN, fields: { values: SYMMETRY_VALUES } } } },
} as const;

/**
 * Resolve every expression of a declaration to its number.
 *
 * What a value means is read from the table of its type in `model-fields`, never
 * from the name of the field that holds it: the unit an expression must have,
 * and the declarations that are taken whole because their dimensions are their
 * own. A field the table lacks is told and left out, and so is an entry that has an
 * expression without a value.
 *
 * @param mount Where a wearer carries the model, and `null` where that is told to be
 *   unknown. Absent where nothing reads the model's own attachment.
 */
export function bindModel(
  context: IAutoMovieCompilerQueryContext,
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>,
  scope: readonly IAutoMovieCompilerOwner[],
  draw: IModelDraw,
  resolve: (
    input: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>,
    path: readonly (string | number)[],
    id: string,
  ) => IModelDraw,
  issues: ModelIssues,
  mount?: IAutoMovieTransform | null,
): IModelInput {
  type Path = readonly (string | number)[];
  type Indices = NonNullable<IModelInput["indices"]>;
  let unresolved: boolean = false;
  let unweighed: boolean = false;
  let drawCauseBySegment: Map<string | number, ModelIssues["errors"][number]> | undefined;
  /** The value of each record in this declaration, by the table that read it. */
  const evaluated: Map<object, Map<IModelField, unknown>> = new Map();
  // Remember the search, including nearer misses, for this binding alone.
  // Each referring expression still takes its own findings at its own path.
  const draws: IPathTree<string, IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw> | null> =
    { next: new Map() };
  const partIndices: number[] = [];
  const indices: { -readonly [Key in keyof Indices]: Indices[Key] } = {};
  const groups = member.field("groups")?.value;
  const expanded = groups?.length
    ? expandModelGroups(member, groups, draw.provenance.models, active, issues)
    : undefined;
  const origin = member.field("origin")?.value;
  const drawings = expanded?.drawings ?? member.field("drawings")?.value;
  const rig = expanded?.rig ?? member.field("rig")?.value;
  const mirrors = member.field("mirrors")?.value;
  const lights = member.field("lights")?.value;
  const fits = expanded?.fits ?? member.field("fits")?.value;
  const formings = expanded?.formings ?? member.field("formings")?.value;
  const outputs = expanded?.outputs ?? member.field("outputs")?.value;
  const unknowns = member.field("unknowns")?.value;
  const equations = member.field("equations")?.value;
  const correction = member.field("correction")?.value;
  const physics = expanded?.physics ?? member.field("physics")?.value;
  if (mount === undefined && member.field("attachment")?.value)
    issues.errors.push(familyFinding("model.bind", "unsupported", ["attachment"], null,
      "The assembly supplies its own placement.", "Mount the attached model independently."));
  const declared = expanded?.parts ?? member.field("parts")!.value;
  const parts = list<IAutoMovieModelElement>("parts", MODEL_ELEMENT_FIELD, declared);
  const coats = member.field("coats")?.value;
  if (coats) {
    const ids = new Set(declared.map(({ id }) => id));
    for (const id of Object.keys(coats))
      if (!ids.has(id))
        issues.tell("model.bind", "reference", ["coats", id], `No declared part named ${id}.`, id);
    for (const [index, part] of parts.entries()) {
      if (!Object.hasOwn(coats, part.id)) continue;
      const coat = coats[part.id]!;
      if (typeof coat === "string") parts[index] = { ...part, color: coat };
      else {
        const { color, roughness, opacity } = coat;
        parts[index] = {
          ...part,
          ...(color !== undefined && { color }),
          ...(roughness !== undefined && { roughness }),
          ...(opacity !== undefined && { opacity }),
        };
      }
    }
  }
  const lists = {
    parts,
    partIndices,
    ...(drawings?.length && { drawings: list<IAutoMovieModelDrawing>("drawings", MODEL_DRAWING_FIELD, drawings) }),
    repeats: list<IAutoMovieModelRepeat>(
      "repeats",
      MODEL_REPEAT_FIELD,
      expanded?.repeats ?? member.field("repeats")?.value,
    ),
    ...(mirrors && { mirrors: list<IAutoMovieModelMirror>("mirrors", MODEL_MIRROR_FIELD, mirrors) }),
    bends: list<IAutoMovieModelBend>(
      "bends",
      MODEL_BEND_FIELD,
      expanded?.bends ?? member.field("bends")?.value,
    ),
    relations: list<IAutoMovieModelRelation>(
      "relations",
      MODEL_RELATION_FIELD,
      expanded?.relations ?? member.field("relations")?.value,
    ),
    sites: list<IAutoMovieModelSite>(
      "sites",
      MODEL_SITE_FIELD,
      expanded?.sites ?? member.field("sites")?.value,
    ),
    joints: list<IAutoMovieModelJoint>(
      "joints",
      MODEL_JOINT_FIELD,
      expanded?.joints ?? member.field("joints")?.value,
    ),
    connections: list<IAutoMovieModelConnection>(
      "connections",
      MODEL_CONNECTION_FIELD,
      expanded?.connections ?? member.field("connections")?.value,
    ),
    fragments: list<IAutoMovieModelFragment>(
      "fragments",
      MODEL_FRAGMENT_FIELD,
      member.field("fragments")?.value,
    ),
    lines: list<IAutoMovieModelLine>(
      "lines",
      MODEL_LINE_FIELD,
      expanded?.lines ?? member.field("lines")?.value,
    ),
    ...(unknowns && { unknowns: list<IAutoMovieModelUnknown>("unknowns", MODEL_UNKNOWN_FIELD, unknowns) }),
    ...(equations && { equations: list<IAutoMovieModelEquation>("equations", MODEL_EQUATION_FIELD, equations) }),
    ...(fits && { fits: list<IAutoMovieModelFit.IDeclared>("fits", MODEL_FIT_FIELD, fits) }),
    ...(formings && { formings: list<IAutoMovieModelForming>("formings", MODEL_FORMING_FIELD, formings) }),
    ...(lights && { lights: list<IAutoMovieModelLight>("lights", MODEL_LIGHT_FIELD, lights) }),
    ...(outputs && { outputs: list<IAutoMovieModelOutput.IDeclared>("outputs", MODEL_OUTPUT_FIELD, outputs) }),
  };
  const riders = member.field("jointReferences")?.value;
  if (riders?.length) {
    const names = new Set(lists.joints.map(({ id }) => id));
    for (const [index, { part, joint }] of riders.entries())
      if (!names.has(joint))
        issues.tell("model.bind", "reference", ["jointReferences", index, "joint"],
          `${part} rides ${joint}, which is no joint of the build.`, joint);
  }
  // Keep empty or unknown swatches for repeat validation. A stated color
  // override takes precedence over the entire cycle on its own template.
  if (coats) for (const [index, repeat] of lists.repeats.entries()) {
    if (!repeat.colors) continue;
    let colors: Record<string, readonly string[]> | undefined;
    for (const [id, cycle] of Object.entries(repeat.colors)) {
      if (!cycle.length || !Object.hasOwn(coats, id)) continue;
      const coat = coats[id]!;
      const color = typeof coat === "string" ? coat : coat.color;
      if (color !== undefined) {
        colors ??= { ...repeat.colors };
        colors[id] = [color];
      }
    }
    if (colors) lists.repeats[index] = { ...repeat, colors };
  }
  const weighed: IAutoMovieModelPhysics | null = physics && active(physics, ["physics"])
    ? bindPhysics(physics)
    : null;
  return {
    ...draw,
    ...lists,
    id: member.id,
    name: member.field("name")!.value,
    family: member.field("draw")!.value.family,
    stands: detachModelData<IModelInput["stands"]>(
      member.field("stands")?.value ?? false,
    ),
    materials: detachModelData<IModelInput["materials"]>(
      member.field("materials")?.value ?? [],
    ),
    images: detachModelData<IModelInput["images"]>(
      member.field("images")?.value ?? [],
    ),
    physics: weighed,
    ...(origin && active(origin, ["origin"]) ? { origin: bind<IAutoMovieModelAnchor>(origin, "origin", MODEL_ANCHOR_FIELD) } : {}),
    ...(rig && active(rig, ["rig"]) ? { rig: bind<IAutoMovieModelRig>(rig, "rig", RIG) } : {}),
    ...(mount && { mount }),
    ...(correction ? { correction } : {}),
    ...(Object.keys(indices).length ? { indices } : {}),
    ...(unweighed ? { unweighed } : {}),
  };

  function active(
    node: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>,
    path: Path,
    condition?: (value: unknown) => unknown,
  ): boolean {
    const selected = holdsChoice(
      draw.provenance.models,
      node.when,
      ({ axis, finding }) => {
        issues.errors.push({
          ...finding("model.bind", path),
          ...(axis === undefined ? {} : causes(axis)),
        });
      },
    );
    return selected && enabledAt(node, path, condition);
  }

  function enabledAt(node: object, path: Path, condition?: (value: unknown) => unknown): boolean {
    if (!("enabled" in node)) return true;
    const value = node.enabled;
    if (value === undefined) return true;
    const at = [...path, "enabled"];
    const enabled = visit(condition ? condition(value) : value, MODEL_PLACE.ratio, at);
    if (enabled === 0 || enabled === undefined) return false;
    if (enabled === 1) return true;
    issues.tell("model.bind", "range", at, "An occurrence condition must give 0 or 1.",
      typeof enabled === "number" ? enabled : null);
    return false;
  }

  function list<Value>(field: string, item: ModelField<Value>, nodes?: readonly IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.INode<Value, string>
  >[]): Value[];
  function list(
    field: string,
    item: IModelField.Reference,
    nodes?: readonly IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>[]
  ): unknown[] {
    const result: unknown[] = [];
    const kept: number[] = field === "parts" ? partIndices : [];
    for (const [index, node] of (nodes ?? []).entries()) {
      const path: Path = [field, index];
      if (!active(node, path)) continue;
      unresolved = false;
      const from: number = issues.errors.length;
      const value: unknown = visit(occurrence(node), item, path);
      if (unresolved) {
        const names: unknown = field === "parts" && "id" in node
          ? [node.id]
          : field === "repeats" && "parts" in node
            ? node.parts
            : [];
        if (Array.isArray(names))
          for (const name of names)
          if (
          typeof name ===
          "string"
        )
          issues.block(name, from);
        continue;
      }
      kept.push(index);
      result.push(value);
    }
    if (listed(field) && kept.length !== (nodes ??
      []).length)
      indices[field] = kept;
    return result;
  }

  function listed(field: string): field is keyof Indices {
    return field !== "parts";
  }

  /** Bind each premise of the mass and the contact alone, so one without a value leaves the others. */
  function bindPhysics(
    node: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.INode<IAutoMovieModelPhysics, string>>,
  ): IAutoMovieModelPhysics | null {
    const source: object = occurrence(node);
    const lost: Set<string> = new Set();
    const kept: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(source)) {
      unresolved = false;
      const found: unknown = evaluateAt({ [name]: value });
      if (unresolved) lost.add(name);
      else if (typeof found === "object") Object.assign(kept, found);
    }
    unresolved = false;
    unweighed =
      ["mass", "massPer", "density", "shares", "balance", "pieces"].some((
      name
    ) => lost.has(name));
    // Without its material the model has nothing that touches or weighs.
    return admitted(kept) ? kept : null;

    function evaluateAt(part: object): unknown {
      return visit(part, MODEL_PHYSICS_FIELD, ["physics"]);
    }

    function admitted(value: object): value is IAutoMovieModelPhysics {
      return "material" in value && value.material !== undefined;
    }
  }

  /** The finding of the draw that explains why a size or a choice has no value. */
  function causes(name: string): Pick<ModelIssues["errors"][number], "causes"> {
    if (!drawCauseBySegment) {
      drawCauseBySegment = new Map();
      for (const entry of issues.errors) {
        if (entry.producer !== "model.draw") continue;
        for (const seg of entry.segments)
          if (!drawCauseBySegment.has(seg)) drawCauseBySegment.set(seg, entry);
      }
    }
    const cause = drawCauseBySegment.get(name);
    return cause ? { causes: [cause] } : {};
  }

  function bind<Value>(node: IAutoMovieCompilerQueryContext.IData<
    IAutoMovieModelDeclaration.INode<Value, string>
  >, field: string, item: ModelField<Value>): Value;
  function bind(node: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IOccurrence>, field: string,
    item: IModelField.Reference): unknown {
    return visit(occurrence(node), item, [field]);
  }

  /** What a node declares, without the selection that admits it. */
  function occurrence(
    { when: _when, enabled: _enabled, ...node }: IAutoMovieCompilerQueryContext.IData<
      IAutoMovieModelDeclaration.IOccurrence
    > & { readonly enabled?: unknown },
  ): object {
    return node;
  }

  function visit(
    node: unknown,
    field: IModelField.Reference,
    path: Path
  ): unknown {
    try {
      return evaluate(node, readModelField(field), path);
    } catch (error) {
      issues.collect(error, "model.bind", path);
      unresolved = true;
      return undefined;
    }
  }

  /**
   * What a field of a record holds. A value that stands at several places is evaluated once
   * for each table that reads it, unless it tells a finding, which belongs to every place.
   * An element of a list is always its own, since later findings are placed by the element.
   */
  function held(
    node: unknown,
    reference: IModelField.Reference,
    path: Path
  ): unknown {
    if (node === null || typeof node !== "object")
      return visit(node, reference, path);
    const field: IModelField = readModelField(reference);
    const known: unknown = evaluated.get(node)?.get(field);
    if (known !== undefined) return known;
    const errors: number = issues.errors.length;
    const warnings: number = issues.warnings.length;
    const value: unknown = visit(node, field, path);
    if (issues.errors.length === errors && issues.warnings.length === warnings) {
      const tables: Map<IModelField, unknown> = evaluated.get(node) ??
        new Map();
      evaluated.set(node, tables.set(field, value));
    }
    return value;
  }

  function evaluate(node: unknown, field: IModelField, path: Path): unknown {
    if (node === null || typeof node !== "object" || ArrayBuffer.isView(node))
      return node;
    // A mesh or a nested declaration owns its names and its draw. Only its own scope may bind them.
    if (field.record === "whole") return node;
    if (Array.isArray(node)) {
      const item = field.record === "plain" ? field : field.list;
      if (!item)
        return issues.fail("model.bind", "unsupported", path, "No list is declared here.");
      if (field === SYMMETRY_VALUES) {
        const values: unknown[] = [];
        for (const [index, value] of (node as readonly object[]).entries()) {
          const at = [...path, index];
          if (!enabledAt(value, at)) continue;
          if ("enabled" in value) {
            const { enabled: _enabled, ...payload } = value;
            values.push(visit(payload, item, at));
          } else values.push(visit(value, item, at));
        }
        return values;
      }
      if (field === MODEL_FINISH_FIELD.bodies) {
        const bodies: unknown[] = [];
        for (const [i, body] of (node as readonly unknown[]).entries()) {
          const at = [...path, i];
          if (!body || typeof body !== "object" || !("enabled" in body) || body.enabled === undefined)
            bodies.push(visit(body, item, at));
          else {
            const condition = [...at, "enabled"];
            const enabled = visit(body.enabled, MODEL_PLACE.ratio, condition);
            if (enabled === 1) bodies.push(visit({ ...body, enabled }, item, at));
            else if (enabled !== 0 && enabled !== undefined)
              issues.tell("model.bind", "range", condition, "A finish body condition must give 0 or 1.",
                typeof enabled === "number" ? enabled : null);
          }
        }
        return bodies;
      }
      return node.map((value: unknown, i: number): unknown =>
        visit(value, i === 0 && field.head ? field.head : item, [...path, i]),
      );
    }
    if (
      (field.number !== undefined ||
      field.record === "plain") &&
      expression(node)
    ) {
      const unit = field.number ?? null;
      const measure: IModelMeasure = modelArithmetic(node, read, path, undefined, unit ?? undefined);
      if (unit !== null && measure.unit !== undefined && measure.unit !== unit)
        throw new RangeError(`Expected ${unit || "a ratio"}, but was given ${measure.unit || "a ratio"}`);
      if (
        unit === null &&
        measure.unit !== undefined &&
        !Object.hasOwn(MODEL_UNIT_EXPONENTS, measure.unit)
      )
        throw new RangeError(`No field takes ${measure.unit}`);
      return measure.value;
    }
    if (field.record === "plain" || field.entries) {
      const each: IModelField.Reference = field.entries ?? (field.fields ? PLAIN : field);
      return Object.fromEntries(
        Object.entries(node).map(([name, value]) => [
          name,
          held(value, field.fields && Object.hasOwn(field.fields, name) ? field.fields[name]! : each, [...path, name]),
        ]),
      );
    }
    const fields: IModelField.Fields | undefined = modelFieldsOf(field, node);
    if (!fields)
      return issues.fail("model.bind", "unsupported", path, "No such record is declared here.");
    return Object.fromEntries(Object.entries(node).flatMap(([name, value]) => {
      const at: Path = [...path, name];
      if (Object.hasOwn(fields, name))
        return [[name, held(value, fields[name]!, at)] as const];
      if (value === undefined) return [[name, value] as const];
      issues.tell("model.bind", "unsupported", at, `The declaration has no field ${name}.`, name);
      return [];
    }));
  }

  function expression(node: object): node is IAutoMovieCompilerQueryContext.IData<
    Exclude<IAutoMovieModelDeclaration.IExpression<string>, number>
  > {
    if ("dimension" in node && typeof node.dimension === "string") {
      for (const key in node)
        if (Object.hasOwn(node, key) && key !== "dimension" && key !== "model")
          return false;
      return true;
    }
    return ("operator" in node && "left" in node && "right" in node) ||
      ("function" in node && (node.function === "ordered" || "of" in node));
  }

  function read(
    { model, dimension }: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>,
    path: Path,
  ): IModelMeasure {
    let source: IModelDraw | undefined = model ? undefined : draw;
    if (model && model.target === "model") {
      const entry = pathNode(
        draws,
        model.scope
          ? [model.id, "exact", ...ownerPath(model.scope)]
          : [model.id, "nearest"],
      );
      if (entry.value === undefined) {
        const chain: readonly IAutoMovieCompilerOwner[] = model.scope ??
          [...scope, { type: "model", id: member.id }];
        entry.value = null;
        for (let n: number = chain.length; n >= 0; --n) {
          const target = context.member("model", model.id, chain.slice(0, n));
          if (target) {
            entry.value = target.field("draw")!.value;
            break;
          }
          if (model.scope) break;
        }
      }
      if (entry.value) source = resolve(entry.value, path, model.id);
    }
    const value: number | undefined = source?.dimensions[dimension];
    const unit: AutoMovieModelUnit | undefined = source?.provenance.units[dimension];
    if (
      source &&
      Object.hasOwn(source.dimensions, dimension) &&
      value !== undefined &&
      unit !== undefined
    )
      return { value, unit };
    issues.errors.push({ ...familyFinding("model.bind", "reference", path, dimension,
      `Unavailable dimension ${dimension} on ${model?.id ?? member.id}`,
      "Correct the indicated model input and its declared references."), ...(model ? {} : causes(dimension)) });
    throw issues;
  }
}
