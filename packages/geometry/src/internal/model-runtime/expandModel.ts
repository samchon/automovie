import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelMirror,
  IAutoMovieModelOutput,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelField } from "../model-fields/IModelField";
import { MODEL_ANCHOR_FIELD } from "../model-fields/MODEL_ANCHOR_FIELD";
import { MODEL_BEND_FIELD } from "../model-fields/MODEL_BEND_FIELD";
import { MODEL_CONNECTION_FIELD } from "../model-fields/MODEL_CONNECTION_FIELD";
import { MODEL_COUPLING_FIELD } from "../model-fields/MODEL_COUPLING_FIELD";
import { MODEL_DRAWING_FIELD } from "../model-fields/MODEL_DRAWING_FIELD";
import { MODEL_ELEMENT_FIELD } from "../model-fields/MODEL_ELEMENT_FIELD";
import { MODEL_EQUATION_FIELD } from "../model-fields/MODEL_EQUATION_FIELD";
import { MODEL_FIT_FIELD } from "../model-fields/MODEL_FIT_FIELD";
import { MODEL_FORMING_FIELD } from "../model-fields/MODEL_FORMING_FIELD";
import { MODEL_FRAGMENT_FIELD } from "../model-fields/MODEL_FRAGMENT_FIELD";
import { MODEL_JOINT_FIELD } from "../model-fields/MODEL_JOINT_FIELD";
import { MODEL_LIGHT_FIELD } from "../model-fields/MODEL_LIGHT_FIELD";
import { MODEL_LINE_FIELD } from "../model-fields/MODEL_LINE_FIELD";
import { MODEL_OUTPUT_FIELD } from "../model-fields/MODEL_OUTPUT_FIELD";
import { MODEL_PHYSICS_FIELD } from "../model-fields/MODEL_PHYSICS_FIELD";
import { MODEL_SITE_FIELD } from "../model-fields/MODEL_SITE_FIELD";
import type { ModelField } from "../model-fields/ModelField";
import { modelFieldsOf } from "../model-fields/modelFieldsOf";
import { readModelField } from "../model-fields/readModelField";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import { copyContactName } from "./copyContactName";
import { copyPartName } from "./copyPartName";
import { modelCourse } from "./modelCourse";
import { modelPartName } from "./modelPartName";

/**
 * Expand declaration occurrences while keeping their course frames lazy and
 * outside the published model.
 *
 * A text is renamed to its copy where the table of its type in `model-fields`
 * says that it names a part, a joint or a site, whatever its field is called. In a list
 * of parts, a name that another repeat copies stands for all its copies.
 *
 * An occurrence that cannot be copied is told and left out. `path` gives the place in
 * the declaration from which an entry of a list comes.
 */
export function expandModel(input: IModelInput, issues: ModelIssues): {
  model: IModelInput;
  frame(
    node: object,
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): IAutoMovieTransform | undefined;
  path(node: object): readonly (string | number)[];
  courses?: ReadonlyMap<number, ReturnType<typeof modelCourse>>;
} {
  type Course = ReturnType<typeof modelCourse>;
  type Path = readonly (string | number)[];
  interface Row {
    ordinal: number;
    spec: IAutoMovieModelRepeat;
    course: Course;
    contacts: Set<string>;
    path: Path;
  }
  const paths: Map<object, Path> = new Map();
  if (input.drawings?.length)
    for (const [i, node] of input.drawings.entries())
      paths.set(node, ["drawings", input.indices?.drawings?.[i] ?? i]);
  for (
    const field of
    ["bends", "connections", "equations", "fits", "formings", "fragments", "joints", "lights", "lines", "mirrors", "outputs", "sites", "unknowns"] as const
  )
    for (const [i, node] of (input[field] ?? []).entries())
      paths.set(node, [field, input.indices?.[field]?.[i] ?? i]);
  for (const [i, node] of (input.rig?.couplings ?? []).entries())
    paths.set(node, ["rig", "couplings", i]);
  const path = (node: object): Path => paths.get(node) ?? [];
  if (!input.repeats?.length)
    return { model: input, frame: () => undefined, path };
  const owners: Map<string, Row> = new Map();
  const inert: Map<object, IModelField> = new Map();
  const frames: Map<object, { course: Course; index: number }> = new Map();
  const templates = new Map(input.parts.map((part) => [part.id, part]));
  const rows: Row[] = [];
  const courses: Map<number, Course> = new Map();
  let mass: number | undefined;
  for (const [i, spec] of input.repeats.entries()) {
    const at: Path = ["repeats", input.indices?.repeats?.[i] ?? i];
    const from: number = issues.errors.length;
    const course = issues.attempt("model.assembly", at, () =>
      modelCourse(spec),
    );
    if (!course) {
      for (const name of spec.parts ?? []) issues.block(name, from);
      continue;
    }
    courses.set(i, course);
    const contacts = new Set(
      [...(spec.joints ?? []), ...(spec.sites ?? [])].map((node) => node.id),
    );
    const row: Row = { ordinal: i, spec, course, contacts, path: at };
    for (const [j, name] of (spec.parts ?? []).entries()) {
      if (issues.blocked.has(name)) continue;
      if (templates.has(name) && !owners.has(name)) owners.set(name, row);
      else issues.tell("model.assembly", "reference", [...at, "parts", j], `Missing or repeated template ${name}`, name);
    }
    for (const [name, colors] of Object.entries(spec.colors ?? {}))
      if (!spec.parts?.includes(name) || !colors.length)
        issues.tell("model.assembly", "reference", [...at, "colors", name],
          colors.length ? `The repeat has no part ${name} to color` : `No color is stated for ${name}`, name);
    if (spec.mass !== undefined && spec.mass < 0)
      issues.tell("model.assembly", "range", [...at, "mass"], "Negative copy mass", spec.mass);
    else if (spec.mass !== undefined)
      mass = (mass ??
      0) + spec.mass * course.count;
    rows.push(row);
  }
  // References to a generated image have the same copy selectors as its
  // source, even in another part's declaration.
  const first = new Map<string, Row>();
  if (input.mirrors?.length)
    for (const row of rows) {
      for (const id of row.contacts) if (!first.has(id)) first.set(id, row);
      for (const { id } of row.spec.couplings ??
        [])
        if (!first.has(id)) first.set(id, row);
    }
  const mirrorRows = input.mirrors?.map((mirror) => {
    const names: [string, string, Row | undefined, Row | undefined][] = [];
    for (const [from, to] of Object.entries(mirror.pairs)) {
      const part = owners.get(from);
      const contact = first.get(from);
      if (part && !templates.has(to)) owners.set(to, part);
      if (contact) {
        contact.contacts.add(to);
        const previous = first.get(to);
        if (!previous || previous.ordinal > contact.ordinal)
          first.set(to, contact);
      }
      names.push([from, to, part, contact]);
    }
    return { mirror, names };
  });
  let physics = input.physics;
  if (mass !== undefined) {
    // The mass that the model states for itself, or the lack of matter, stands.
    if (
      !physics ||
      physics.mass !== undefined ||
      physics.density !== undefined ||
      physics.massPer
    )
      issues.tell("model.assembly", "unsupported", ["physics"],
        "Repeated mass requires one physical material and no other mass basis", mass);
    else physics = { ...physics, mass };
  }
  /** The copies of each part, in the order of the parts. */
  const made: IAutoMovieModelElement[][] = input.parts.map(() => []);
  const connections: IAutoMovieModelConnection[] = [];
  const skipped: Set<string> = new Set();
  // A list may take all copies of a part, so the copies a course leaves out are known first.
  for (const [i, element] of input.parts.entries()) {
    const row = owners.get(element.id);
    if (!row || issues.blocked.has(element.id)) continue;
    const from: number = issues.errors.length;
    const { [element.id]: colors = [] } = row.spec.colors ?? {};
    if (row.spec.fill?.length && element.shape.type !== "box") {
      issues.tell("model.assembly", "unsupported", [...row.path, "fill"],
        "A filled repeat needs box templates", element.id);
      issues.block(element.id, from);
      continue;
    }
    for (let k: number = 0; k < row.course.count; ++k) {
      const id = partName(row, element.id, k);
      const phase = row.spec.cross ? Math.floor(k / row.spec.count!) + k % row.spec.count! : k;
      const color = colors[phase % colors.length] ?? element.color;
      const node = stopped(from)
        ? undefined
        : attempt(
            { ...element, id, ...(color !== undefined && { color }),
              ...(row.spec.fill?.length && element.shape.type === "box" && {
                shape: { ...element.shape, [row.spec.fill.length]: row.course.copyLengths![k]! },
              }) },
            MODEL_ELEMENT_FIELD,
            row,
            k,
            ["parts", indexOfPart(i)],
          );
      if (!node) {
        skipped.add(id);
        if (stopped(from)) issues.block(id, from);
        continue;
      }
      frames.set(node, { course: row.course, index: k });
      made[i]!.push(node);
    }
  }
  for (const [i, element] of input.parts.entries()) {
    if (owners.has(element.id) || issues.blocked.has(element.id)) continue;
    const from: number = issues.errors.length;
    const node = external(element, MODEL_ELEMENT_FIELD, [
      "parts",
      indexOfPart(i),
    ]);
    if (node) made[i]!.push(node);
    else issues.block(element.id, from);
  }
  // Matter whose names cannot be read stays as it is stated, and that is told.
  if (physics)
    physics = external(physics, MODEL_PHYSICS_FIELD, ["physics"]) ?? physics;
  const sites: IAutoMovieModelSite[] = externals(input.sites, MODEL_SITE_FIELD);
  const joints: IAutoMovieModelJoint[] = externals(
    input.joints,
    MODEL_JOINT_FIELD,
  );
  const couplings: IAutoMovieModelCoupling[] = (input.rig?.couplings ?? []).flatMap(
    (node): readonly IAutoMovieModelCoupling[] =>
      isCopied(node)
        ? externals<IAutoMovieModelRepeat.ICoupling>(
            [node],
            MODEL_COUPLING_FIELD,
          )
        : [node],
  );
  const copied: IAutoMovieModelRepeat.ICoupling[] = [];
  for (const link of input.connections) {
    const child = modelPartName(link.child.part);
    const row = child === null ? undefined : owners.get(child);
    if (!row || link.child.copy) {
      connections.push(...externals([link], MODEL_CONNECTION_FIELD));
      continue;
    }
    const from: number = issues.errors.length;
    for (let k: number = 0; k < row.course.count && !stopped(from); ++k) {
      const node = attempt(link, MODEL_CONNECTION_FIELD, row, k, path(link));
      if (node && !skipped.has(modelPartName(node.child.part)!))
        connections.push(node);
    }
  }
  for (const row of rows) {
    /** Contacts of which one copy failed. The cause holds for the others as well. */
    const failed: Set<object> = new Set();
    const selectors = row.spec.couplings?.map((coupling) =>
      coordinatesOf(coupling).some(({ copy }) => copy !== undefined),
    );
    for (let k: number = 0; k < row.course.count; ++k) {
      for (const [n, joint] of (row.spec.joints ?? []).entries())
        contact(joint, MODEL_JOINT_FIELD, joints, row, k, [...row.path, "joints", n], failed);
      for (const [n, site] of (row.spec.sites ?? []).entries())
        contact(site, MODEL_SITE_FIELD, sites, row, k, [...row.path, "sites", n], failed);
      for (const [n, coupling] of (row.spec.couplings ?? []).entries())
        contact(coupling, MODEL_COUPLING_FIELD, copied, row, k, [...row.path, "couplings", n], failed, (
          value,
        ) => {
          if (!selectors![n]) return true;
          const coordinates = coordinatesOf(value);
          return new Set(coordinates.map(({ of, axis }) => JSON.stringify([of, axis]))).size === coordinates.length;
        });
    }
  }
  couplings.push(...copied);
  const mirrors = mirrorRows?.map((
    { mirror, names },
  ): IAutoMovieModelMirror => {
    const pairs: [string, string][] = [];
    for (const [from, to, part, contact] of names) {
      if (!part && !contact) pairs.push([from, to]);
      if (part)
        for (let k: number = 0; k < part.course.count; ++k) {
          const id = partName(part, from, k);
          if (skipped.has(id)) skipped.add(partName(part, to, k));
          else pairs.push([id, partName(part, to, k)]);
        }
      if (contact)
        for (let k: number = 0; k < contact.course.count; ++k)
          pairs.push([contactName(contact, from, k), contactName(contact, to, k)]);
    }
    const expanded = { ...mirror, pairs: Object.fromEntries(pairs) };
    paths.set(expanded, path(mirror));
    return expanded;
  });
  const origin = input.origin &&
    external(input.origin, MODEL_ANCHOR_FIELD, ["origin"]);
  const { origin: _origin, ...rest } = input;
  return {
    model: {
      ...rest,
      ...(typeof input.stands !== "boolean" && { stands: input.stands.flatMap(copiesOf) }),
      parts: made.flat(),
      ...(mirrors && { mirrors }),
      partIndices: made.flatMap((copies, i) => copies.map(() => indexOfPart(i))),
      connections,
      ...(input.drawings?.length && { drawings: input.drawings.flatMap(expandDrawing) }),
      sites,
      joints,
      physics,
      fragments: externals(input.fragments, MODEL_FRAGMENT_FIELD),
      lines: externals(input.lines, MODEL_LINE_FIELD),
      ...(input.equations && { equations: externals(input.equations, MODEL_EQUATION_FIELD) }),
      ...(input.bends && { bends: externals(input.bends, MODEL_BEND_FIELD) }),
      ...(input.fits && { fits: input.fits.flatMap(expandFit) }),
      ...(input.formings && { formings: externals(input.formings, MODEL_FORMING_FIELD) }),
      ...(input.lights && { lights: externals(input.lights, MODEL_LIGHT_FIELD) }),
      ...(input.outputs && { outputs: input.outputs.flatMap(expandOutput) }),
      ...(origin && { origin }),
      ...(couplings.length && { rig: { ...input.rig, couplings } }),
    },
    frame(node, resolve) {
      const value = frames.get(node);
      return value?.course.frame(value.index, resolve);
    },
    path,
    courses,
  };

  /** A repeated part by all its copies, and any other name as it is. */
  function copiesOf(name: string): readonly string[] {
    const row: Row | undefined = owners.get(name);
    if (!row) return [name];
    const copies: string[] = [];
    for (let k: number = 0; k < row.course.count; ++k) {
      const id: string = partName(row, name, k);
      if (!skipped.has(id)) copies.push(id);
    }
    return copies;
  }

  function indexOfPart(i: number): number {
    return input.partIndices?.[i] ?? i;
  }

  /** A depth fit names a group. A contact fit needs an oriented pair at each station. */
  function expandFit(fit: IAutoMovieModelFit.IDeclared): IAutoMovieModelFit.IDeclared[] {
    if (!fit.contact) return externals([fit], MODEL_FIT_FIELD);
    if (fit.parts.length !== 2) return [fit];
    const [a, b] = fit.parts;
    const left = owners.get(a!);
    const right = owners.get(b!);
    const row = left ?? right;
    if (!row) return [fit];
    if (left && right && left !== right) {
      issues.tell("model.fit", "reference", [...path(fit), "parts"],
        "A contact fit across separate repeats needs explicit copy names.", null);
      return [];
    }
    const result: IAutoMovieModelFit.IDeclared[] = [];
    for (let k = 0; k < row.course.count; ++k) {
      const first = left ? partName(left, a!, k) : a!;
      const second = right ? partName(right, b!, k) : b!;
      if (skipped.has(first) || skipped.has(second)) continue;
      const copy = { ...fit, parts: [first, second] };
      paths.set(copy, path(fit));
      result.push(copy);
    }
    return result;
  }

  /** Keep a channel's stated factor on each surviving copy of its target. */
  function expandOutput(output: IAutoMovieModelOutput.IDeclared): IAutoMovieModelOutput.IDeclared[] {
    const { to } = output;
    if (!("part" in to) || !owners.has(to.part))
      return externals([output], MODEL_OUTPUT_FIELD);
    return copiesOf(to.part).map((part) => {
      const node: IAutoMovieModelOutput.IDeclared = { ...output, to: { ...to, part } };
      paths.set(node, path(output));
      return node;
    });
  }

  function expandDrawing(
    drawing: IAutoMovieModelDrawing,
  ): IAutoMovieModelDrawing[] {
    const { part, copy } = drawing;
    const name: string = typeof part === "string" ? part : part.path[0];
    const row: Row | undefined = owners.get(name);
    if (!row || copy) return externals([drawing], MODEL_DRAWING_FIELD);
    const result: IAutoMovieModelDrawing[] = [];
    for (let k: number = 0; k < row.course.count; ++k) {
      const id: string = partName(row, name, k);
      if (skipped.has(id)) continue;
      const node: IAutoMovieModelDrawing = {
        ...drawing,
        part: typeof part === "string"
          ? id
          : { ...part, path: [id, ...part.path.slice(1)] },
      };
      paths.set(node, path(drawing));
      result.push(node);
    }
    return result;
  }

  /** Whether an error was told since there were `from` of them. */
  function stopped(from: number): boolean {
    return issues.errors.length > from;
  }

  function partName(
    { spec, course }: Row,
    name: string,
    index: number,
  ): string {
    return copyPartName(spec, course, name, index);
  }
  function contactName(
    { spec, course }: Row,
    name: string,
    index: number,
  ): string {
    return copyContactName(spec, course, name, index);
  }
  function externals<T extends object>(
    nodes: readonly T[],
    field: ModelField<T>,
  ): T[] {
    const kept: T[] = [];
    for (const node of nodes) {
      const value = external(node, field, path(node));
      if (value) kept.push(value);
    }
    return kept;
  }
  function external<T extends object>(
    node: T,
    field: ModelField<T>,
    at: Path,
  ): T | undefined {
    return issues.attempt("model.assembly", at, () => {
      const value = copy(node, field, undefined, 0);
      if (!value)
        throw new RangeError("An external reference needs an existing copy");
      paths.set(value, at);
      return value;
    });
  }
  function attempt<T extends object>(
    node: T,
    field: ModelField<T>,
    row: Row,
    k: number,
    at: Path,
  ): T | undefined {
    const value = issues.attempt("model.assembly", at, () =>
      copy(node, field, row, k),
    );
    if (value) paths.set(value, at);
    return value;
  }
  function contact<T extends { readonly id: string }>(
    node: T, field: ModelField<T>, output: T[], row: Row, k: number, at: Path, failed: Set<object>,
    holds: (value: T) => boolean = () => true,
  ): void {
    if (failed.has(node)) return;
    const from: number = issues.errors.length;
    const value = attempt(
      { ...node, id: contactName(row, node.id, k) },
      field,
      row,
      k,
      at,
    );
    if (value && holds(value)) output.push(value);
    if (stopped(from)) failed.add(node);
  }
  function copy<T extends object>(
    source: T,
    field: ModelField<T>,
    row: Row | undefined,
    k: number,
  ): T | undefined;
  function copy(
    source: object,
    field: IModelField.Reference,
    row: Row | undefined,
    k: number,
  ): unknown {
    let absent: boolean = false;
    const node: unknown = rewrite(source, field, undefined);
    return absent ? undefined : node;

    /** `which` is the copy a part's name asks for, as the record around it says. */
    function rewrite(
      value: unknown,
      reference: IModelField.Reference,
      which: unknown,
    ): unknown {
      const field: IModelField = readModelField(reference);
      if (typeof value === "string") return name(value, field, which);
      if (
        typeof value !== "object" ||
        value === null ||
        ArrayBuffer.isView(value) ||
        field.record
      )
        return value;
      // A frozen row of plain numeric data has no names, copy selectors,
      // diagnostics or frames. Mutable inputs still get independent copies.
      if (row && Array.isArray(value) && (inert.get(value) === field ||
        (Object.isFrozen(value) && fixedNumbers(value)))) {
        inert.set(value, field);
        return value;
      }
      if (Array.isArray(value)) {
        const items: readonly unknown[] = value;
        return items.flatMap((item, i): unknown[] => {
          const each: IModelField.Reference = i === 0 && field.head ? field.head : field.list!;
          const owner = typeof item === "string" && each !== field.head
            ? ownerOfAll(item, readModelField(each).text, which)
            : undefined;
          return owner ? Array.from({ length: owner.course.count }, (_, n) => partName(owner, String(item), n))
            .filter((id) => !skipped.has(id)) : [rewrite(item, each, which)];
        });
      }
      const fields: IModelField.Fields | undefined = modelFieldsOf(
        field,
        value,
      );
      const own: unknown = fields && (Object.hasOwn(fields, "part") || Object.hasOwn(fields, "copy"))
        ? "copy" in value
          ? value.copy
          : undefined
        : which;
      const node: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const stated: IModelField.Reference | undefined = fields?.[key];
        const text: IModelField["text"] = readModelField(stated ?? {}).text;
        if (text === "which") continue;
        node[key] = rewrite(item, (field.entries ?? stated)!, own);
        if (
          row &&
          item === "copy" &&
          text === "copy" &&
          fields &&
          Object.hasOwn(fields, "count")
        )
          node["count"] = row.course.count;
      }
      if (row && "part" in value && value.part === null) {
        // The next station of a filled cell ends at its own opening,
        // even when the next named copy starts across that opening.
        const index = own === "next" && row.spec.fill && row.spec.course.type === "line" &&
          row.spec.course.space === "start" ? row.course.count + k : indexOf(row, own);
        frames.set(node, { course: row.course, index });
      }
      return node;
    }

    /**
     * The repeat of which a name in a list takes every copy. The parts of the repeat
     * that is being copied keep to their own copy, unless the field takes them all.
     */
    function ownerOfAll(
      item: string,
      text: IModelField["text"],
      which: unknown,
    ): Row | undefined {
      const owner: Row | undefined = owners.get(item);
      return text === "parts" || (text === "part" && which === undefined && owner !== row)
        ? owner
        : undefined;
    }

    function name(item: string, field: IModelField, which: unknown): unknown {
      if (field.text === "copy" && row && item === "copy") return k;
      if (field.text === "contact")
        return row?.contacts.has(item) ? contactName(row, item, k) : item;
      if (field.text === "joint") {
        if (row?.contacts.has(item)) return copyOf(row, contactName);
        if (which !== undefined)
          throw new RangeError(`${item} is no joint of this repeat and has no copies here`);
        return item;
      }
      const owner = field.text === "part" ? owners.get(item) : undefined;
      return owner ? copyOf(owner, partName) : item;

      function copyOf(owner: Row, named: typeof partName): string {
        const index = indexOf(owner, which);
        if (index < 0)
          throw new RangeError("A named part cannot select the course base");
        if (index < owner.course.count) return named(owner, item, index);
        absent = true;
        return item;
      }
    }

    function indexOf(owner: Row, which: unknown): number {
      if (which === "first") return 0;
      if (which === "last") return owner.course.count - 1;
      if (owner !== row)
        throw new RangeError("A repeated part needs an explicit copy");
      if (which === "base") return -1;
      return which === "next"
        ? owner.course.closed
          ? (k + 1) % owner.course.count
          : k + 1
        : k;
    }
  }
}

/** Only recursively frozen numeric leaves in ordinary lists and records. */
function fixedNumbers(value: unknown): boolean {
  if (typeof value === "number") return true;
  if (!value || typeof value !== "object" || !Object.isFrozen(value))
    return false;
  if (Array.isArray(value)) return value.every(fixedNumbers);
  return !("copy" in value) && Object.values(value).every(fixedNumbers);
}

/** The coordinates that a coupling ties to each other. */
function coordinatesOf(
  coupling: IAutoMovieModelRepeat.ICoupling,
): readonly IAutoMovieModelRepeat.ICoordinate[] {
  return coupling.type === "sum"
    ? coupling.terms.flatMap(({ coordinate, times }) => (times
        ? [coordinate, times]
        : [coordinate]))
    : [coupling.leader, coupling.follower];
}

/** Whether a repeat may state this coupling too, so its names are read by the one table of both. */
function isCopied(
  coupling: IAutoMovieModelCoupling,
): coupling is IAutoMovieModelRepeat.ICoupling {
  return Object.hasOwn(MODEL_COUPLING_FIELD.types, coupling.type);
}
