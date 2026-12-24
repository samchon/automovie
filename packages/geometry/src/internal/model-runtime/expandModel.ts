import type {
  IAutoMovieModelAnchor, IAutoMovieModelConnection, IAutoMovieModelElement, IAutoMovieModelJoint,
  IAutoMovieModelRepeat, IAutoMovieModelSite, IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelField } from "../model-fields/IModelField";
import { MODEL_ANCHOR_FIELD } from "../model-fields/MODEL_ANCHOR_FIELD";
import { MODEL_CONNECTION_FIELD } from "../model-fields/MODEL_CONNECTION_FIELD";
import { MODEL_ELEMENT_FIELD } from "../model-fields/MODEL_ELEMENT_FIELD";
import { MODEL_JOINT_FIELD } from "../model-fields/MODEL_JOINT_FIELD";
import { MODEL_LINE_FIELD } from "../model-fields/MODEL_LINE_FIELD";
import { MODEL_SITE_FIELD } from "../model-fields/MODEL_SITE_FIELD";
import type { ModelField } from "../model-fields/ModelField";
import { modelFieldsOf } from "../model-fields/modelFieldsOf";
import { readModelField } from "../model-fields/readModelField";
import type { IModelInput } from "./IModelInput";
import { copyContactName } from "./copyContactName";
import { copyPartName } from "./copyPartName";
import { modelCourse } from "./modelCourse";
import { modelPartName } from "./modelPartName";

/**
 * Expand declaration occurrences while keeping their course frames lazy and
 * outside the published model.
 *
 * A text is renamed to its copy where the table of its type in `model-fields`
 * says that it names a part, a joint or a site, whatever its field is called.
 */
export function expandModel(input: IModelInput, blocked: ReadonlySet<string>): {
  model: IModelInput;
  frame(node: object, resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform): IAutoMovieTransform | undefined;
} {
  type Course = ReturnType<typeof modelCourse>;
  interface Row {
    spec: IAutoMovieModelRepeat;
    course: Course;
    contacts: Set<string>;
  }
  if (!input.repeats?.length) return { model: input, frame: () => undefined };
  const owners: Map<string, Row> = new Map();
  const frames: WeakMap<object, { course: Course; index: number }> = new WeakMap();
  const templates = new Map(input.parts.map((part) => [part.id, part]));
  const rows: Row[] = [];
  let mass: number | undefined;
  for (const spec of input.repeats) {
    const course = modelCourse(spec);
    const contacts = new Set([...(spec.joints ?? []), ...(spec.sites ?? [])].map((node) => node.id));
    const row: Row = { spec, course, contacts };
    for (const name of spec.parts ?? []) {
      if (blocked.has(name)) continue;
      if (!templates.has(name) || owners.has(name)) throw new RangeError(`Missing or repeated template ${name}`);
      owners.set(name, row);
    }
    if (spec.mass !== undefined) {
      if (spec.mass < 0) throw new RangeError("Negative copy mass");
      mass = (mass ?? 0) + spec.mass * course.count;
    }
    rows.push(row);
  }
  let physics = input.physics;
  if (mass !== undefined) {
    if (!physics || physics.mass !== undefined || physics.density !== undefined || physics.massPer)
      throw new RangeError("Repeated mass requires one physical material and no other mass basis");
    physics = { ...physics, mass };
  }
  const parts: IAutoMovieModelElement[] = [];
  const partIndices: number[] = [];
  const connections: IAutoMovieModelConnection[] = [];
  const skipped: Set<string> = new Set();
  for (const [i, element] of input.parts.entries()) {
    const row = owners.get(element.id);
    const index = input.partIndices?.[i] ?? i;
    if (!row) {
      parts.push(external(element, MODEL_ELEMENT_FIELD));
      partIndices.push(index);
      continue;
    }
    for (let k: number = 0; k < row.course.count; ++k) {
      const id = partName(row, element.id, k);
      const node = copy({ ...element, id }, MODEL_ELEMENT_FIELD, row, k);
      if (!node) { skipped.add(id); continue; }
      frames.set(node, { course: row.course, index: k });
      parts.push(node);
      partIndices.push(index);
    }
  }
  // A site may list all copies of a part, so the copies a course leaves out are known first.
  const sites: IAutoMovieModelSite[] = input.sites.map((site) => external(site, MODEL_SITE_FIELD));
  const joints: IAutoMovieModelJoint[] = input.joints.map((joint) => external(joint, MODEL_JOINT_FIELD));
  for (const link of input.connections) {
    const child = modelPartName(link.child.part);
    const row = child === null ? undefined : owners.get(child);
    if (!row || link.child.copy) { connections.push(external(link, MODEL_CONNECTION_FIELD)); continue; }
    for (let k: number = 0; k < row.course.count; ++k) {
      const node = copy(link, MODEL_CONNECTION_FIELD, row, k);
      if (node && !skipped.has(modelPartName(node.child.part)!)) connections.push(node);
    }
  }
  for (const row of rows) {
    for (let k: number = 0; k < row.course.count; ++k) {
      for (const joint of row.spec.joints ?? []) {
        const node = copy({ ...joint, id: contactName(row, joint.id, k) }, MODEL_JOINT_FIELD, row, k);
        if (node) joints.push(node);
      }
      for (const site of row.spec.sites ?? []) {
        const node = copy({ ...site, id: contactName(row, site.id, k) }, MODEL_SITE_FIELD, row, k);
        if (node) sites.push(node);
      }
    }
  }
  return { model: { ...input, parts, partIndices, connections, sites, joints, physics,
    lines: input.lines.map((line) => external(line, MODEL_LINE_FIELD)), ...(input.origin && { origin: external(input.origin, MODEL_ANCHOR_FIELD) }) },
    frame(node, resolve) {
      const value = frames.get(node);
      return value?.course.frame(value.index, resolve);
    } };

  function partName({ spec, course }: Row, name: string, index: number): string {
    return copyPartName(spec, course, name, index);
  }
  function contactName({ spec, course }: Row, name: string, index: number): string {
    return copyContactName(spec, course, name, index);
  }
  function external<T extends object>(node: T, field: ModelField<T>): T {
    const value = copy(node, field, undefined, 0);
    if (!value) throw new RangeError("An external reference needs an existing copy");
    return value;
  }
  function copy<T extends object>(source: T, field: ModelField<T>, row: Row | undefined, k: number): T | undefined;
  function copy(source: object, field: IModelField.Reference, row: Row | undefined, k: number): unknown {
    let absent: boolean = false;
    const node: unknown = rewrite(source, field, undefined);
    return absent ? undefined : node;

    /** `which` is the copy a part's name asks for, as the record around it says. */
    function rewrite(value: unknown, reference: IModelField.Reference, which: unknown): unknown {
      const field: IModelField = readModelField(reference);
      if (typeof value === "string") return name(value, field, which);
      if (typeof value !== "object" || value === null || ArrayBuffer.isView(value) || field.record) return value;
      if (Array.isArray(value)) {
        const items: readonly unknown[] = value;
        return items.flatMap((item, i): unknown[] => {
          const each: IModelField.Reference = i === 0 && field.head ? field.head : field.list!;
          const owner = typeof item === "string" && readModelField(each).text === "parts" ? owners.get(item) : undefined;
          return owner ? Array.from({ length: owner.course.count }, (_, n) => partName(owner, String(item), n))
            .filter((id) => !skipped.has(id)) : [rewrite(item, each, which)];
        });
      }
      const fields: IModelField.Fields | undefined = modelFieldsOf(field, value);
      const own: unknown = fields && Object.hasOwn(fields, "part") ? "copy" in value ? value.copy : undefined : which;
      const node: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const stated: IModelField.Reference | undefined = fields?.[key];
        node[key] = rewrite(item, (field.entries ?? stated)!, own);
        if (row && item === "copy" && readModelField(stated ?? {}).text === "copy") node["count"] = row.course.count;
      }
      if (row && "part" in value && value.part === null)
        frames.set(node, { course: row.course, index: indexOf(row, own) });
      return node;
    }

    function name(item: string, field: IModelField, which: unknown): unknown {
      if (field.text === "copy" && row && item === "copy") return k;
      if (field.text === "contact") return row?.contacts.has(item) ? contactName(row, item, k) : item;
      const owner = field.text === "part" ? owners.get(item) : undefined;
      if (!owner) return item;
      const index = indexOf(owner, which);
      if (index < 0) throw new RangeError("A named part cannot select the course base");
      if (index < owner.course.count) return partName(owner, item, index);
      absent = true;
      return item;
    }

    function indexOf(owner: Row, which: unknown): number {
      if (which === "first") return 0;
      if (which === "last") return owner.course.count - 1;
      if (owner !== row) throw new RangeError("A repeated part needs an explicit copy");
      if (which === "base") return -1;
      return which === "next" ? owner.course.closed ? (k + 1) % owner.course.count : k + 1 : k;
    }
  }
}
