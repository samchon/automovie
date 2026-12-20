import type {
  IAutoMovieModelAnchor, IAutoMovieModelConnection, IAutoMovieModelElement, IAutoMovieModelJoint,
  IAutoMovieModelPoint, IAutoMovieModelShape, IAutoMovieModelSite, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { add, dot, normalize, scale } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPlacement } from "./IModelPlacement";
import { invertFrame } from "./invertFrame";
import { modelAnchor } from "./modelAnchor";
import { modelPartName } from "./modelPartName";
import { partSpan } from "./partSpan";
import { placementExtent } from "./placementExtent";

export function placeModel(
  input: IModelInput,
  build: (shape: IAutoMovieModelShape, physical: boolean) => readonly IModelForm[],
): {
  placed: Map<string, IModelPlacement>;
  anchor: (a: IAutoMovieModelAnchor) => IAutoMovieTransform;
} {
  const elements: Map<string, IAutoMovieModelElement> = new Map();
  const connections: Map<string, IAutoMovieModelConnection> = new Map();
  const contacts: Map<string, IAutoMovieModelJoint | IAutoMovieModelSite> = new Map();
  const placed: Map<string, IModelPlacement> = new Map();
  const stack: Set<string> = new Set();
  for (const element of input.parts) {
    if (!element.id || elements.has(element.id)) throw new RangeError(`Duplicate part ${element.id}`);
    elements.set(element.id, element);
  }
  for (const link of input.connections) {
    const name: string = modelPartName(link.child.part)!;
    if (!elements.has(name) || connections.has(name)) throw new RangeError(`Invalid connection child ${name}`);
    connections.set(name, link);
  }
  for (const value of [...input.joints, ...input.sites]) {
    if (!value.id || contacts.has(value.id)) throw new RangeError(`Duplicate joint or site ${value.id}`);
    contacts.set(value.id, value);
  }
  const ordered: Map<string, IModelPlacement> = new Map();
  for (const name of elements.keys()) {
    const result: IModelPlacement = place(name);
    if (result.forms.length) ordered.set(name, result);
  }
  if (input.origin || input.stands) {
    const origin: IAutoMovieVector3 = input.origin ? anchor(input.origin).translation : { x: 0, y: 0, z: 0 };
    const shift: IAutoMovieVector3 = {
      x: -origin.x, y: input.stands ? -placementExtent(ordered.values()).min.y : 0, z: -origin.z,
    };
    for (const item of ordered.values())
      item.frame = { ...item.frame, translation: add(item.frame.translation, shift) };
  }
  return { placed: ordered, anchor };

  function anchor(a: IAutoMovieModelAnchor): IAutoMovieTransform {
    return modelAnchor(a, place, contact, (): Iterable<IModelPlacement> => placed.values());
  }

  function contact(name: string): IAutoMovieTransform {
    const value = contacts.get(name);
    if (!value || stack.has("contact:" + name)) throw new RangeError(`Missing or cyclic contact ${name}`);
    stack.add("contact:" + name);
    const result: IAutoMovieTransform = anchor(value.at);
    stack.delete("contact:" + name);
    return result;
  }

  function place(name: string): IModelPlacement {
    const known: IModelPlacement | undefined = placed.get(name);
    if (known) {
      if (!known.forms.length) throw new RangeError(`Reference to vanished part ${name}`);
      return known;
    }
    const element: IAutoMovieModelElement | undefined = elements.get(name);
    if (!element || stack.has("part:" + name)) throw new RangeError(`Missing or cyclic part ${name}`);
    stack.add("part:" + name);
    const link = connections.get(name);
    const shape: IAutoMovieModelShape = resolve(element.shape);
    const forms: readonly IModelForm[] = build(shape, !!input.physics && !element.drawn);
    const item: IModelPlacement = { element, forms, frame: identity() };
    if (link) {
      if (shape.type === "strut" || shape.type === "plate" || shape.type === "oval" || link.child.axes === "model")
        throw new RangeError(`Part ${name} already determines its own placement`);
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
    stack.delete("part:" + name);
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
