import type {
  IAutoMovieModelAnchor, IAutoMovieModelBend, IAutoMovieModelConnection, IAutoMovieModelElement, IAutoMovieModelJoint,
  IAutoMovieModelOutlinePoint, IAutoMovieModelPoint, IAutoMovieModelShape, IAutoMovieModelSite, IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { modelClearance } from "../model-clearance/modelClearance";
import type { IModelForm } from "../model-form/IModelForm";
import { extrusionRings } from "../model-form/extrusionRings";
import { torusPlan } from "../model-form/torusPlan";
import { scatteredForm } from "../model-pattern/scatteredForm";
import { foliageForm } from "../model-vegetation/foliageForm";
import { drapeForms } from "../model-wrapping/drapeForms";
import { strapForms } from "../model-wrapping/strapForms";
import { skinForm } from "../model-skin/skinForm";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { add } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPlacement } from "./IModelPlacement";
import { ModelIssues } from "./ModelIssues";
import { bendModel } from "./bendModel";
import { checkModelClosure } from "./checkModelClosure";
import { expandModel } from "./expandModel";
import { floorChains } from "./floorChains";
import { invertFrame } from "./invertFrame";
import { modelAnchor } from "./modelAnchor";
import { modelPartName } from "./modelPartName";
import { nestedForms } from "./nestedForms";
import { movingParts } from "./movingParts";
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
  const { model: input, frame: copy } = expandModel(source, issues.blocked);
  const elements: Map<string, IAutoMovieModelElement> = new Map();
  const connections: Map<string, IAutoMovieModelConnection> = new Map();
  const closures = new Map<number, IAutoMovieModelConnection>();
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
    if (!element.envelope) continue;
    if (element.mass !== undefined || element.massPer || element.share !== undefined || element.density !== undefined ||
      (element.shape.type === "strut" && typeof element.shape.radius === "object"))
      issues.fail("model.assembly", "unsupported", ["parts", index], "An envelope is measured from and weighs nothing.",
        element.id);
  }
  for (const [i, link] of input.connections.entries()) {
    const name: string = modelPartName(link.child.part)!;
    if (issues.blocked.has(name)) continue;
    const shape = elements.get(name)?.shape;
    if (!shape) {
      issues.errors.push(familyFinding("model.assembly", "reference", ["connections", i, "child", "part"],
        name, "Missing connection child.", "Name a declared part."));
    } else if (connections.has(name) || shape.type === "strut" || shape.type === "plate" || shape.type === "oval") {
      closures.set(i, link);
    } else connections.set(name, link);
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
  const bends: Map<string, IAutoMovieModelBend> = new Map();
  for (const [i, bend] of (input.bends ?? []).entries()) {
    const shape = elements.get(bend.part)?.shape;
    if (shape?.type !== "strut" || typeof shape.radius !== "number" || shape.round || shape.vanish)
      issues.fail("model.bend", "reference", ["bends", i, "part"],
        "A bend requires a straight, flat-ended strut with a stated radius.", bend.part);
    if (bends.has(bend.part))
      issues.fail("model.bend", "duplicate", ["bends", i, "part"], "Only one bend can own the bar.", bend.part);
    bends.set(bend.part, bend);
  }
  floorChains(elements);
  const moving = movingParts(elements, connections);
  const weigh = prepareStrutMass(input, elements, place);
  const ordered: Map<string, IModelPlacement> = new Map();
  for (const name of elements.keys()) {
    try {
      const result: IModelPlacement = placed.get(name) ?? place(name);
      if (result.forms.length && !result.element.envelope) ordered.set(name, result);
    } catch (error) {
      issues.collect(error, "model.assembly", ["parts", indices.get(name)!]);
    }
  }
  if (issues.errors.length) throw issues;
  for (const [index, link] of closures) {
    try {
      if (link.clear) throw new RangeError("Only the placing connection may move a part for clearance");
      checkModelClosure(anchor(link.parent), anchor(link.child));
    } catch (error) {
      issues.collect(error, "model.assembly", ["connections", index]);
    }
  }
  if (issues.errors.length) throw issues;
  // An envelope has placed the parts measured from it, and the compiled model has none.
  const compiled: IModelInput = {
    ...input, parts: input.parts.filter((part) => !part.envelope),
    partIndices: input.parts.flatMap((part, i) => part.envelope ? [] : [input.partIndices?.[i] ?? i]),
  };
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
    return { input: compiled, placed: ordered, anchor: (a, measure) => compose(transform, anchor(a, measure)) };
  }
  return { input: compiled, placed: ordered, anchor };

  function anchor(a: IAutoMovieModelAnchor, measure?: (length: number, aperture: number) => void): IAutoMovieTransform {
    return modelAnchor(a, place, contact,
      (): Iterable<IModelPlacement> => [...placed.values()].filter(({ element }) => !element.envelope), copy, measure);
  }

  function contact(name: string, within?: IModelPlacement): IAutoMovieTransform {
    const value = contacts.get(name);
    const member = value ? undefined : within?.nested?.model.affordances.find((site) => site.id === name);
    if (member) return compose(within!.frame, member.frame);
    if (!value || stack.has("contact:" + name)) throw new RangeError(`Missing or cyclic contact ${name}`);
    stack.add("contact:" + name);
    try {
      return anchor(value.at);
    } finally {
      stack.delete("contact:" + name);
    }
  }

  function place(name: string): IModelPlacement {
    const owner = moving.owner.get(name);
    if (owner && owner !== name && !placed.has(owner)) place(owner);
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
      if (element.massPer || (element.mass !== undefined && element.mass !== mass))
        throw new RangeError("The stated strut mass differs from its sizing mass");
      shape = { ...shape, radius: { ...shape.radius, mass } };
      element = { ...element, mass };
    }
    const draw: (() => IModelForm) | undefined = scattered(name, shape, index);
    if (draw) {
      if (link || (input.physics && !element.drawn) || element.mass !== undefined || element.massPer ||
        element.density !== undefined || element.share !== undefined)
        throw new RangeError("Scattered copies are a drawing placed by its own bearing, without independent mass");
      const { frame, ...drawing } = draw();
      const item: IModelPlacement = { element, forms: [{ ...drawing, frame: identity() }], frame };
      placed.set(name, item);
      return item;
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
      if (element.mass !== undefined || element.massPer || element.share !== undefined || element.density !== undefined)
        throw new RangeError(`Skin ${name} cannot carry mass`);
      const item: IModelPlacement = { element, forms: [skinForm(shape, place, anchor)], frame: identity() };
      placed.set(name, item);
      return item;
    }
    const nested = shape.type === "assembly" ? input.assemblies?.[index] : undefined;
    if (shape.type === "assembly" && (!nested || element.mass !== undefined || element.massPer ||
        element.share !== undefined || element.density !== undefined))
      throw new RangeError(`Assembly ${name} requires its own resolved mass source`);
    const clear = shape.type === "strut" ? shape.clear : link?.clear;
    if (shape.type === "strut" && shape.clear) {
      if (shape.vanish) throw new RangeError("A vanishing strut cannot set clearance");
      const { clear: _clear, ...bar } = shape;
      shape = bar;
    }
    const forms: readonly IModelForm[] = nested ? nestedForms(nested, element.envelope) : build(shape, !!input.physics && !element.drawn, index);
    const bend = bends.get(name);
    const item: IModelPlacement = {
      ...(bend && { bend: bendModel(bend, forms[0]!) }),
      ...(nested && { nested }),
      element: shape === element.shape ? element : { ...element, shape }, forms, frame: identity(),
    };
    if (link) {
      if (shape.type === "strut" || shape.type === "plate" || shape.type === "oval" || link.child.axes === "model")
        throw new RangeError(`Part ${name} already determines its own placement`);
      const parent = modelPartName(link.parent.part);
      if (parent !== null && elements.get(parent)?.shape.type === "skin")
        throw new RangeError(`Skin ${parent} cannot carry a connection`);
      const { stands, ...base } = link.parent;
      const target: IAutoMovieTransform = anchor(stands ? base : link.parent);
      const own: IAutoMovieTransform = modelAnchor(link.child,
        (id: string): IModelPlacement => id === name ? item : place(id), contact, () => [item]);
      item.frame = compose(target, invertFrame(own));
    }
    if (!link && shape.type !== "strut" && shape.type !== "plate" && shape.type !== "oval" &&
      shape.type !== "path" && shape.type !== "convex" && shape.type !== "loft")
      item.frame = copy(element, anchor) ?? item.frame;
    const members = moving.groups.get(name);
    if (members) {
      try {
        // Resolve obstacles outside the temporary frames of a hanging group.
        if (clear) for (const obstacle of clear.parts) place(modelPartName(obstacle)!);
        placed.set(name, item);
        const group = [item, ...members.map(place)];
        const delta = clear ? modelClearance(group, clear, place)
          : { x: 0, y: -anchor(link!.parent.stands!).translation.y, z: 0 };
        // Standing shift or clearance offset can overflow to Infinity.
        if (Math.abs(delta.y) === Infinity) throw new RangeError("No finite placement for hanging parts");
        for (const child of group)
          child.frame = { ...child.frame, translation: add(child.frame.translation, delta) };
      } catch (error) {
        for (const id of [name, ...members]) {
          placed.delete(id);
          issues.blocked.add(id);
        }
        issues.collect(error, "model.assembly", link
          ? ["connections", input.connections.indexOf(link), ...(clear ? ["clear"] : ["parent", "stands"])]
          : ["parts", index, "shape", "clear"]);
        throw issues;
      }
    } else placed.set(name, item);
    return item;
  }

  /** What draws a shape whose copies another part or an axis bears. */
  function scattered(name: string, shape: IAutoMovieModelShape, index: number): (() => IModelForm) | undefined {
    if (shape.type === "foliage") return () => foliageForm(name, shape, place, anchor);
    if (shape.type !== "pattern") return undefined;
    const { element, rule } = shape;
    return rule.type === "scatter"
      ? () => scatteredForm(name, rule, build(element, false, index), place, anchor) : undefined;
  }

  function resolve(shape: IAutoMovieModelShape): IAutoMovieModelShape {
    const point = (p: IAutoMovieModelPoint): IAutoMovieVector3 => "part" in p ? anchor(p).translation : p;
    const end = (p: IAutoMovieModelAnchor): IAutoMovieModelAnchor => ({ part: null, offset: anchor(p).translation });
    const ring = (items: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieModelOutlinePoint[] =>
      items.map((p) => "part" in p ? point(p) : p);
    switch (shape.type) {
      case "pattern": {
        const element: IAutoMovieModelShape = resolve(shape.element);
        if (shape.rule.type !== "lattice") return { ...shape, element };
        const { fill, loose } = shape.rule;
        return { ...shape, element, rule: { ...shape.rule,
          fill: "outline" in fill
            ? { ...fill, outline: ring(fill.outline), ...(fill.holes && { holes: fill.holes.map(ring) }) } : fill,
          ...(loose && { loose: ring(loose) }) } };
      }
      case "torus": {
        const winds = shape.winds;
        if (!winds?.after?.length) return shape;
        if (new Set(winds.after).size !== winds.after.length) throw new RangeError("Repeated rope deduction");
        let length = winds.length;
        for (const id of winds.after) {
          const { element, forms } = place(id);
          const geometry = forms[0]!.geometry;
          if (element.shape.type === "torus") length -= torusPlan(element.shape).length;
          else if (element.shape.type === "strut" && geometry.type === "primitive" && "height" in geometry.shape)
            length -= geometry.shape.height;
          else throw new RangeError(`Rope length requires a strut or torus at ${id}`);
        }
        return { ...shape, winds: { length, turns: winds.turns } };
      }
      case "strut":
      case "oval":
      case "plate": return { ...shape, from: end(shape.from), to: end(shape.to) };
      case "convex": return { ...shape, points: shape.points.map(point) };
      case "path": return { ...shape, points: shape.points.map((p) => "center" in p ? p : point(p)) };
      case "net": return "corners" in shape ? shape
        : { ...shape, outline: ring(shape.outline) };
      case "extrusion":
      case "sheet": {
        const holes = shape.holes ? { holes: shape.holes.map(ring) } : {};
        return shape.type === "sheet" ? { ...shape, outline: ring(shape.outline), ...holes }
          : extrusionRings({ ...shape, outer: ring(shape.outer), ...holes });
      }
      case "loft": {
        const section = (row: typeof shape.outer[number]) => "radius" in row ? row : row.map(point);
        return { ...shape, outer: shape.outer.map(section), ...(shape.inner ? { inner: shape.inner.map(section) } : {}) };
      }
      case "assembly":
      case "bar":
      case "box":
      case "capsule":
      case "cone":
      case "cylinder":
      case "dome":
      case "drape":
      case "ellipsoid":
      case "foliage":
      case "growth":
      case "masonry":
      case "mesh":
      case "revolution":
      case "ring":
      case "skin":
      case "sphere":
      case "stone":
      case "strap":
      case "sweep":
      case "track":
      case "tube": return shape;
    }
  }
}
