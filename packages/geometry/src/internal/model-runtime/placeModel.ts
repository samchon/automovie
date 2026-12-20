import type {
  IAutoMovieModelAnchor, IAutoMovieModelConnection, IAutoMovieModelElement, IAutoMovieModelJoint,
  IAutoMovieModelPoint, IAutoMovieModelShape, IAutoMovieModelSite, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { IModelForm } from "../model-form/IModelForm";
import { drapeForms } from "../model-wrapping/drapeForms";
import { strapForms } from "../model-wrapping/strapForms";
import { skinForm } from "../model-skin/skinForm";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { add, dot, normalize, scale } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPlacement } from "./IModelPlacement";
import { ModelIssues } from "./ModelIssues";
import { expandModel } from "./expandModel";
import { floorChains } from "./floorChains";
import { invertFrame } from "./invertFrame";
import { modelAnchor } from "./modelAnchor";
import { modelPartName } from "./modelPartName";
import { nestedForms } from "./nestedForms";
import { partSpan } from "./partSpan";
import { placementExtent } from "./placementExtent";
import { prepareStrutMass } from "./prepareStrutMass";

export function placeModel(
  source: IModelInput,
  build: (shape: IAutoMovieModelShape, physical: boolean, index: number) => readonly IModelForm[],
  issues: ModelIssues = new ModelIssues(),
): {
  input: IModelInput;
  placed: Map<string, IModelPlacement>;
  anchor: (a: IAutoMovieModelAnchor, measure?: (length: number, aperture: number) => void) => IAutoMovieTransform;
} {
  const { model: input, frame: copy } = expandModel(source);
  const elements: Map<string, IAutoMovieModelElement> = new Map();
  const connections: Map<string, IAutoMovieModelConnection> = new Map();
  const contacts: Map<string, IAutoMovieModelJoint | IAutoMovieModelSite> = new Map();
  const placed: Map<string, IModelPlacement> = new Map();
  const stack: Set<string> = new Set();
  const indices: Map<string, number> = new Map();
  for (const [i, element] of input.parts.entries()) {
    const index: number = input.partIndices?.[i] ?? i;
    if (!element.id || elements.has(element.id)) {
      issues.errors.push(familyFinding("model.assembly", "duplicate", ["parts", index, "id"], element.id,
        "A part needs a unique name.", "Name the part uniquely."));
      continue;
    }
    indices.set(element.id, index);
    elements.set(element.id, element);
  }
  for (const [i, link] of input.connections.entries()) {
    const name: string = modelPartName(link.child.part)!;
    if (issues.blocked.has(name)) continue;
    if (!elements.has(name) || connections.has(name)) {
      issues.errors.push(familyFinding("model.assembly", elements.has(name) ? "duplicate" : "reference",
        ["connections", i, "child", "part"], name, "Invalid connection child.", "Connect each child once."));
      continue;
    }
    connections.set(name, link);
  }
  for (const field of ["joints", "sites"] as const) {
    for (const [index, value] of input[field].entries()) {
      if (!value.id || contacts.has(value.id)) {
        issues.errors.push(familyFinding("model.assembly", "duplicate", [field, index, "id"], value.id,
          "Joint and site names must be unique.", "Use a distinct name."));
        continue;
      }
      contacts.set(value.id, value);
    }
  }
  floorChains(elements);
  const weigh = prepareStrutMass(input, elements, place);
  const ordered: Map<string, IModelPlacement> = new Map();
  for (const name of elements.keys()) {
    try {
      const result: IModelPlacement = placed.get(name) ?? place(name);
      if (result.forms.length) ordered.set(name, result);
    } catch (error) {
      issues.collect(error, "model.assembly", ["parts", indices.get(name)!]);
    }
  }
  if (issues.errors.length) throw issues;
  const mount = input.mount;
  if (input.origin || input.stands || mount) {
    const origin: IAutoMovieVector3 = input.origin ? anchor(input.origin).translation : { x: 0, y: 0, z: 0 };
    const shift: IAutoMovieVector3 = {
      x: -origin.x, y: input.stands ? -placementExtent(ordered.values()).min.y : 0, z: -origin.z,
    };
    const base: IAutoMovieTransform = { ...identity(), translation: shift };
    const transform = mount ? compose(mount, base) : base;
    // Keep local frames available to dependent anchors. Move each final frame once.
    for (const [name, item] of ordered)
      ordered.set(name, { ...item, frame: compose(transform, item.frame) });
    return { input, placed: ordered, anchor: (a, measure) => compose(transform, anchor(a, measure)) };
  }
  return { input, placed: ordered, anchor };

  function anchor(a: IAutoMovieModelAnchor, measure?: (length: number, aperture: number) => void): IAutoMovieTransform {
    return modelAnchor(a, place, contact, (): Iterable<IModelPlacement> => placed.values(), copy, measure);
  }

  function contact(name: string): IAutoMovieTransform {
    const value = contacts.get(name);
    if (!value || stack.has("contact:" + name)) throw new RangeError(`Missing or cyclic contact ${name}`);
    stack.add("contact:" + name);
    try {
      return anchor(value.at);
    } finally {
      stack.delete("contact:" + name);
    }
  }

  function place(name: string): IModelPlacement {
    const known: IModelPlacement | undefined = placed.get(name);
    if (known) {
      if (!known.forms.length) throw new RangeError(`Reference to vanished part ${name}`);
      return known;
    }
    const element: IAutoMovieModelElement | undefined = elements.get(name);
    if (issues.blocked.has(name)) throw issues;
    if (!element) throw new RangeError(`Missing part ${name}`);
    const index: number = indices.get(name)!;
    if (stack.has("part:" + name))
      return issues.fail("model.assembly", "cycle", ["parts", index], "Cyclic placement.", name);
    stack.add("part:" + name);
    try {
      return buildOne(name, element, index);
    } catch (error) {
      issues.blocked.add(name);
      issues.collect(error, "model.assembly", ["parts", index, "shape"]);
      throw issues;
    } finally {
      stack.delete("part:" + name);
    }
  }

  function buildOne(name: string, element: IAutoMovieModelElement, index: number): IModelPlacement {
    const link = connections.get(name);
    let shape: IAutoMovieModelShape = resolve(element.shape);
    if (shape.type === "strut" && typeof shape.radius === "object") {
      const mass = weigh(shape.radius);
      if (element.mass !== undefined && element.mass !== mass)
        throw new RangeError("The stated strut mass differs from its sizing mass");
      shape = { ...shape, radius: { ...shape.radius, mass } };
      element = { ...element, mass };
    }
    if (shape.type === "strap" || shape.type === "drape") {
      if (link) throw new RangeError(`Wrapped part ${name} already determines its placement`);
      const forms = shape.type === "strap" ? strapForms(shape, place, anchor) : drapeForms(shape, place, anchor);
      const item: IModelPlacement = { element, forms, frame: identity() };
      placed.set(name, item);
      return item;
    }
    if (shape.type === "skin") {
      if (link || input.origin || input.stands || input.mount)
        throw new RangeError(`Skin ${name} requires model coordinates without a connection, mount, origin or stands`);
      if (element.mass !== undefined || element.share !== undefined || element.density !== undefined)
        throw new RangeError(`Skin ${name} cannot carry mass`);
      const item: IModelPlacement = { element, forms: [skinForm(shape, place, anchor)], frame: identity() };
      placed.set(name, item);
      return item;
    }
    const nested = shape.type === "assembly" ? input.assemblies?.[index] : undefined;
    if (shape.type === "assembly" && (!nested || element.mass !== undefined ||
        element.share !== undefined || element.density !== undefined))
      throw new RangeError(`Assembly ${name} requires its own resolved mass source`);
    const forms: readonly IModelForm[] = nested ? nestedForms(nested) : build(shape, !!input.physics && !element.drawn, index);
    const item: IModelPlacement = {
      ...(nested && { nested }),
      element: shape === element.shape ? element : { ...element, shape }, forms, frame: identity(),
    };
    if (link) {
      if (shape.type === "strut" || shape.type === "plate" || shape.type === "oval" || link.child.axes === "model")
        throw new RangeError(`Part ${name} already determines its own placement`);
      const parent = modelPartName(link.parent.part);
      if (parent !== null && elements.get(parent)?.shape.type === "skin")
        throw new RangeError(`Skin ${parent} cannot carry a connection`);
      const target: IAutoMovieTransform = anchor(link.parent);
      const own: IAutoMovieTransform = modelAnchor(link.child,
        (id: string): IModelPlacement => id === name ? item : place(id), contact, () => [item]);
      item.frame = compose(target, invertFrame(own));
      if (link.clear) {
        const direction: IAutoMovieVector3 = normalize(link.clear.toward);
        let stop: number = -Infinity;
        for (const target of link.clear.parts) {
          const other: IModelPlacement = place(modelPartName(target)!);
          for (const form of other.forms)
            stop = Math.max(stop, partSpan(form.geometry, compose(other.frame, form.frame), direction)[1]);
        }
        let near: number = Infinity;
        for (const form of forms) near = Math.min(near, partSpan(form.geometry, compose(item.frame, form.frame), direction)[0]);
        if (!dot(direction, direction) || !Number.isFinite(stop) || link.clear.with?.length)
          throw new RangeError("Clearance needs a direction and resolved obstacles");
        item.frame.translation = add(item.frame.translation, scale(direction, Math.max(0, stop + link.clear.gap - near)));
      }
    }
    if (!link && shape.type !== "strut" && shape.type !== "plate" && shape.type !== "oval" &&
      shape.type !== "path" && shape.type !== "convex" && shape.type !== "loft")
      item.frame = copy(element, anchor) ?? item.frame;
    placed.set(name, item);
    return item;
  }

  function resolve(shape: IAutoMovieModelShape): IAutoMovieModelShape {
    const point = (p: IAutoMovieModelPoint): IAutoMovieVector3 => "part" in p ? anchor(p).translation : p;
    const end = (p: IAutoMovieModelAnchor): IAutoMovieModelAnchor => ({ part: null, offset: anchor(p).translation });
    switch (shape.type) {
      case "strut":
      case "oval":
      case "plate": return { ...shape, from: end(shape.from), to: end(shape.to) };
      case "convex": return { ...shape, points: shape.points.map(point) };
      case "path": return { ...shape, points: shape.points.map((p) => "center" in p ? p : point(p)) };
      case "net": return "corners" in shape ? shape
        : { ...shape, outline: shape.outline.map((p) => "part" in p ? point(p) : p) };
      case "extrusion":
      case "sheet": {
        const ring = (items: readonly import("@automovie/interface").IAutoMovieModelOutlinePoint[]) =>
          items.map((p) => "part" in p ? point(p) : p);
        const holes = shape.holes ? { holes: shape.holes.map(ring) } : {};
        return shape.type === "sheet" ? { ...shape, outline: ring(shape.outline), ...holes }
          : { ...shape, outer: ring(shape.outer), ...holes };
      }
      case "loft": {
        const section = (row: typeof shape.outer[number]) => "radius" in row ? row : row.map(point);
        return { ...shape, outer: shape.outer.map(section), ...(shape.inner ? { inner: shape.inner.map(section) } : {}) };
      }
      default: return shape;
    }
  }
}
