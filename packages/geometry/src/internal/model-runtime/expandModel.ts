import type {
  IAutoMovieModelAnchor, IAutoMovieModelConnection, IAutoMovieModelElement, IAutoMovieModelJoint,
  IAutoMovieModelRepeat, IAutoMovieModelSite, IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import { copyContactName } from "./copyContactName";
import { copyPartName } from "./copyPartName";
import { modelCourse } from "./modelCourse";
import { modelPartName } from "./modelPartName";

/** Expand declaration occurrences while keeping their course frames lazy and outside the published model. */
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
  const sites: IAutoMovieModelSite[] = input.sites.map((site) => external(site));
  const joints: IAutoMovieModelJoint[] = input.joints.map((joint) => external(joint));
  const skipped: Set<string> = new Set();
  for (const [i, element] of input.parts.entries()) {
    const row = owners.get(element.id);
    const index = input.partIndices?.[i] ?? i;
    if (!row) {
      parts.push(external(element));
      partIndices.push(index);
      continue;
    }
    for (let k: number = 0; k < row.course.count; ++k) {
      const id = partName(row, element.id, k);
      const node = copy({ ...element, id }, row, k);
      if (!node) { skipped.add(id); continue; }
      frames.set(node, { course: row.course, index: k });
      parts.push(node);
      partIndices.push(index);
    }
  }
  for (const link of input.connections) {
    const child = modelPartName(link.child.part);
    const row = child === null ? undefined : owners.get(child);
    if (!row || link.child.copy) { connections.push(external(link)); continue; }
    for (let k: number = 0; k < row.course.count; ++k) {
      const node = copy(link, row, k);
      if (node && !skipped.has(modelPartName(node.child.part)!)) connections.push(node);
    }
  }
  for (const row of rows) {
    for (let k: number = 0; k < row.course.count; ++k) {
      for (const joint of row.spec.joints ?? []) {
        const node = copy({ ...joint, id: contactName(row, joint.id, k) }, row, k);
        if (node) joints.push(node);
      }
      for (const site of row.spec.sites ?? []) {
        const node = copy({ ...site, id: contactName(row, site.id, k) }, row, k);
        if (node) sites.push(node);
      }
    }
  }
  for (const site of sites) {
    if (!site.cover) continue;
    site.cover = { clear: site.cover.clear.flatMap((id) => {
      const row = owners.get(id);
      if (!row) return [id];
      return Array.from({ length: row.course.count }, (_, i) => partName(row, id, i))
        .filter((name) => !skipped.has(name));
    }) };
  }
  return { model: { ...input, parts, partIndices, connections, sites, joints, physics,
    lines: input.lines.map((line) => external(line)), ...(input.origin && { origin: external(input.origin) }) },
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
  function external<T extends object>(node: T): T {
    const value = copy(node, undefined, 0);
    if (!value) throw new RangeError("An external reference needs an existing copy");
    return value;
  }
  function copy<T extends object>(source: T, row: Row | undefined, k: number): T | undefined {
    const node = structuredClone(source);
    let absent: boolean = false;
    rewrite(node, "");
    return absent ? undefined : node;

    function rewrite(value: object, field: string): void {
      if (ArrayBuffer.isView(value)) return;
      if (field === "model" && "type" in value) return;
      const which = "copy" in value ? value.copy : undefined;
      if (row && "part" in value && value.part === null) {
        const i = indexOf(row, which);
        frames.set(value, { course: row.course, index: i });
      }
      if (row && "index" in value && value.index === "copy") {
        Reflect.set(value, "index", k);
        Reflect.set(value, "count", row.course.count);
      }
      for (const [key, item] of Object.entries(value)) {
        if (typeof item === "object" && item !== null) rewrite(item, Array.isArray(value) ? field : key);
        if (typeof item !== "string") continue;
        if (["part", "materialPart", "through"].includes(key) ||
          (Array.isArray(value) && ["parts", "carries", "chain", "path"].includes(field))) {
          const owner = owners.get(item);
          if (!owner) continue;
          const index = indexOf(owner, which);
          if (index < 0) throw new RangeError("A named part cannot select the course base");
          if (index >= owner.course.count) { absent = true; continue; }
          Reflect.set(value, key, partName(owner, item, index));
        } else if (row?.contacts.has(item) && (["rides", "contact", "gate"].includes(key) ||
          (field === "follows" && key === "id"))) Reflect.set(value, key, contactName(row, item, k));
      }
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
