import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelBend,
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelForming,
  IAutoMovieModelJoint,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelPoint,
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelSite,
  IAutoMovieModelUnknown,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { admitBicubicAtlas } from "../bicubic-atlas/admitBicubicAtlas";
import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import { familyFinding } from "../family/familyFinding";
import { findingSegments } from "../family/findingSegments";
import { modelClearance } from "../model-clearance/modelClearance";
import { mountClearance } from "../model-clearance/mountClearance";
import type { IModelForm } from "../model-form/IModelForm";
import { extrusionRings } from "../model-form/extrusionRings";
import { mirrorOutline } from "../model-form/mirrorOutline";
import { orderLoft } from "../model-form/orderLoft";
import { sizingWeight } from "../model-form/sizingWeight";
import { torusPlan } from "../model-form/torusPlan";
import { weighedExtrusion } from "../model-form/weighedExtrusion";
import { scatteredForm } from "../model-pattern/scatteredForm";
import { movedSkin } from "../model-skin/movedSkin";
import { skinForm } from "../model-skin/skinForm";
import { validateExtents } from "../model-validation/validateExtents";
import { validateTransformScalars } from "../model-validation/validateTransformScalars";
import type { TellWrap } from "../model-wrapping/TellWrap";
import { drapeForms } from "../model-wrapping/drapeForms";
import { overForms } from "../model-wrapping/overForms";
import { strapForms } from "../model-wrapping/strapForms";
import { linkPlace } from "../rig-pose/linkPlace";
import { linkTurn } from "../rig-pose/linkTurn";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { solveUnknowns } from "../unknown-measures/solveUnknowns";
import { add } from "../vectors/vector3";
import type { IModelImages } from "./IModelImages";
import type { IModelInput } from "./IModelInput";
import type { IModelPartBinding } from "./IModelPartBinding";
import type { IModelPlacement } from "./IModelPlacement";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
import { bendModel } from "./bendModel";
import { checkModelClosure } from "./checkModelClosure";
import { equationRows } from "./equationRows";
import { expandModel } from "./expandModel";
import { invertFrame } from "./invertFrame";
import { mirrorAxis } from "./mirrorAxis";
import { mirrorForm } from "./mirrorForm";
import { mirrorFrame } from "./mirrorFrame";
import { mirrorModel } from "./mirrorModel";
import { modelAnchor } from "./modelAnchor";
import { modelPartName } from "./modelPartName";
import { moveImages } from "./moveImages";
import { movingParts } from "./movingParts";
import { nestedForms } from "./nestedForms";
import { placementExtent } from "./placementExtent";
import { prepareSizingMass } from "./prepareSizingMass";
import { reshapeModelForms } from "./reshapeModelForms";
import { terminateSpan } from "./terminateSpan";

/**
 * Place every part that can be placed. A part whose shape or place cannot be read is
 * left out and told, and so is each part that hangs from it, with that one as its cause.
 */
export function placeModel(
  source: IModelInput,
  build: (
    shape: IAutoMovieModelShape,
    physical: boolean,
    index: number,
  ) => readonly IModelForm[],
  issues: ModelIssues,
): {
  input: IModelInput;
  images: IModelImages;
  placed: Map<string, IModelPlacement>;
  rootTransform?: IAutoMovieTransform;
  anchor: (
    a: IAutoMovieModelAnchor,
    measure?: (length: number, aperture: number) => void,
  ) => IAutoMovieTransform;
  /** The place in the declaration of an entry of one of its lists. */
  path: (node: object) => Path;
  partPath: (id: string) => Path;
  courses?: ReturnType<typeof expandModel>["courses"];
} {
  const expanded = expandModel(source, issues);
  const { frame: copy } = expanded;
  const { input, images, path } = mirrorModel(expanded, issues);
  const elements: Map<string, IAutoMovieModelElement> = new Map();
  const connections: Map<string, IAutoMovieModelConnection> = new Map();
  const closures: IAutoMovieModelConnection[] = [];
  const contacts: Map<string, IAutoMovieModelJoint | IAutoMovieModelSite> = new Map();
  /** What an anchor has told. The same one may be read many times. */
  const heard: Set<string> = new Set();
  const placed: Map<string, IModelPlacement> = new Map();
  const stack: Set<string> = new Set();
  const indices: Map<string, number> = new Map();
  /** Parts whose bend or other shapes were read, with success or a finding. */
  const tried: Set<string> = new Set();
  const partPath = (id: string): Path => indices.has(id)
    ? ["parts", indices.get(id)!]
    : ["parts"];
  for (const [i, element] of input.parts.entries()) {
    const index: number = input.partIndices?.[i] ?? i;
    if (!element.id || elements.has(element.id)) {
      issues.tell(
        "model.assembly",
        "duplicate",
        ["parts", index, "id"],
        "A part needs a unique name.",
        element.id,
      );
      continue;
    }
    indices.set(element.id, index);
    elements.set(element.id, element);
    if (!element.envelope) continue;
    if (element.mass !== undefined || element.massPer || element.share !== undefined || element.density !== undefined ||
      sizingWeight(element.shape))
      issues.tell("model.assembly", "unsupported", ["parts", index], "An envelope is measured from and weighs nothing.",
        element.id);
  }
  for (const link of input.connections) {
    const name: string = modelPartName(link.child.part)!;
    if (issues.blocked.has(name)) continue;
    if (images.parts.has(name)) {
      issues.tell(
        "model.assembly",
        "conflict",
        [...path(link), "child", "part"],
        "A mirror image takes its placement from its source.",
        name,
      );
      continue;
    }
    const shape = elements.get(name)?.shape;
    if (!shape) {
      issues.tell(
        "model.assembly",
        "reference",
        [...path(link), "child", "part"],
        "Missing connection child.",
        name,
      );
    } else if (
      connections.has(name) ||
      shape.type === "strut" ||
      shape.type === "plate" ||
      shape.type === "oval"
    ) {
      closures.push(link);
    } else connections.set(name, link);
  }
  for (const field of ["joints", "sites"] as const) {
    for (const value of input[field]) {
      if (!value.id || contacts.has(value.id)) {
        issues.tell(
          "model.assembly",
          "duplicate",
          [...path(value), "id"],
          "Joint and site names must be unique.",
          value.id,
        );
        continue;
      }
      contacts.set(value.id, value);
    }
  }
  const bends: Map<string, IAutoMovieModelBend> = new Map();
  for (const bend of input.bends ?? []) {
    if (issues.blocked.has(bend.part)) continue;
    const at: Path = path(bend);
    if (!elements.has(bend.part))
      issues.tell("model.bend", "reference", [...at, "part"], "A bend requires a part of the model.", bend.part);
    else if (bends.has(bend.part))
      issues.tell("model.bend", "duplicate", [...at, "part"], "Only one bend can own the bar.", bend.part);
    else bends.set(bend.part, bend);
  }
  const formings: Map<string, IAutoMovieModelForming> = new Map();
  for (const forming of input.formings ?? []) {
    const { part, rows } = forming;
    if (issues.blocked.has(part)) continue;
    const at: Path = path(forming);
    if (!elements.has(part))
      issues.tell("model.assembly", "reference", [...at, "part"], "The part that changes its shape is missing.", part);
    else if (formings.has(part) || bends.has(part))
      issues.tell("model.assembly", "conflict", [...at, "part"], "Another declaration changes this part already.", part);
    else if (rows.length < 2 || rows.filter(({ shape }) => !shape).length !== 1 ||
      rows.some(({ at: value }, i) => i > 0 && value <= rows[i - 1]!.at))
      issues.tell("model.assembly", "range", [...at, "rows"],
        "The shapes need two rising values at least and one row for the part's own shape.", part);
    else formings.set(part, forming);
  }
  const moving = movingParts(elements, connections, issues, partPath, path);
  let weigh = prepareSizingMass(input, elements, place);
  /** The values of the unknown measures. */
  let values: ReadonlyMap<string, number> = new Map();
  /** The unknown measures that decided each placed part. */
  const reads: Map<string, ReadonlySet<string>> = new Map();
  /** The same for each part and each equation being read now, the innermost last. */
  const reading: Set<string>[] = [];
  /** The frames of the joints and sites that were read, with the unknown measures that decided each. */
  const named: Map<string, { readonly frame: IAutoMovieTransform; readonly reads: ReadonlySet<string> }> = new Map();
  /** How often an anchor has measured all parts that stood by then. Another moment gives another answer. */
  let surveys: number = 0;
  settle();
  const ordered: Map<string, IModelPlacement> = new Map();
  for (const name of elements.keys()) {
    try {
      const result: IModelPlacement = placed.get(name) ?? place(name);
      if (result.forms.length && !result.element.envelope)
        ordered.set(name, result);
    } catch (error) {
      // A part that is left out has told why.
      if (!(error instanceof
        LeftOut))
        issues.collect(error, "model.assembly", partPath(name));
    }
  }
  for (const link of closures) issues.attempt("model.assembly", path(link), () => {
    if (link.clear)
      throw new RangeError("Only the placing connection may move a part for clearance");
    checkModelClosure(anchor(link.parent), anchor(link.child));
  });
  for (const equation of input.equations ??
    []) issues.attempt("model.assembly", path(equation), () => {
    const missing: number = Math.max(...equationRows(equation, anchor).map(Math.abs));
    if (missing > PLACEMENT_ACCURACY)
      throw new RangeError(`No value of the unknown measures holds this equation, and ${missing} ${
        equation.type === "angle" || equation.type === "parallel" ? "rad" : "m"} is missing`);
  });
  // An envelope has placed the parts measured from it, and the compiled model has none.
  const compiled: IModelInput = {
    ...input, parts: input.parts.filter((part) => !part.envelope),
    partIndices: input.parts.flatMap((part, i) => part.envelope ? [] : [input.partIndices?.[i] ?? i]),
    ...(input.bends && { bends: input.bends.filter((bend) =>
      bends.get(bend.part) === bend && placed.get(bend.part)?.bend) }),
    ...(input.formings && { formings: input.formings.filter((forming) =>
      formings.get(forming.part) === forming && placed.get(forming.part)?.formed) }),
  };
  for (const [part, stated] of [...bends, ...formings]) {
    const item: IModelPlacement | undefined = placed.get(part);
    if (item && !item.bend && !item.formed && !tried.has(part))
      issues.tell("model.assembly", "unsupported", [...path(stated), "part"],
        "A part that lies over others or is scattered has no shape of its own to change.", part);
  }
  const { mount, clear } = input;
  if (input.origin || input.stands || mount) {
    const rigLinks: ReadonlySet<string> = new Set(
      input.skinRig?.rig.links.map(({ id }) => id) ?? [],
    );
    const origin: IAutoMovieVector3 = (input.origin &&
      issues.attempt("model.assembly", ["origin"], () => anchor(input.origin!).translation)) ?? { x: 0, y: 0, z: 0 };
    const support: readonly IModelPlacement[] = standing(input.stands);
    let extentSupport: readonly IModelPlacement[] = support;
    if (
      input.skinRig &&
      support.some(
        (item) =>
          item.binding?.attachedBone !== null &&
          item.binding?.attachedBone !== undefined &&
          rigLinks.has(item.binding.attachedBone),
      )
    ) {
      try {
        const posed = prepareRigPoser(input.skinRig);
        const boneFrames: Map<string, IAutoMovieTransform> = new Map();
        posed.rig.links.forEach(({ id }, idx) => {
          boneFrames.set(
            id,
            of(linkPlace(posed.rest.frames, idx), linkTurn(posed.rest.frames, idx)),
          );
        });
        extentSupport = support.map((item) => {
          const bone: string | null | undefined = item.binding?.attachedBone;
          const carrier: IAutoMovieTransform | undefined =
            bone !== null && bone !== undefined ? boneFrames.get(bone) : undefined;
          return carrier
            ? { ...item, frame: compose(carrier, item.frame) }
            : item;
        });
      } catch {
        // Invalid rig is reported by rig validation; fall back to local frames.
      }
    }
    const shift: IAutoMovieVector3 = {
      x: -origin.x,
      y: extentSupport.length
        ? -placementExtent(extentSupport).min.y
        : 0,
      z: -origin.z,
    };
    const base: IAutoMovieTransform = { ...identity(), translation: shift };
    const at: IAutoMovieTransform = mount ? compose(mount, base) : base;
    // A model that meets nothing stands where it is mounted, and the finding says so.
    const moved = clear && issues.attempt("model.attachment", ["attachment", "clear"], () =>
      mountClearance(ordered.values(), at, clear));
    const transform: IAutoMovieTransform = moved
      ? { ...at, translation: add(at.translation, moved) }
      : at;
    // Keep local frames available to dependent anchors. Move each final frame once;
    // parts rigidly attached to a rig bone keep their bone-local transform because
    // the rig root itself moves by `transform`.
    for (const [name, item] of ordered) {
      if (item.element.shape.type === "skin") {
        ordered.set(name, {
          ...item,
          forms: item.forms.map((form) => movedSkin(form, transform)),
        });
      } else if (
        item.binding?.attachedBone !== null &&
        item.binding?.attachedBone !== undefined &&
        rigLinks.has(item.binding.attachedBone)
      ) {
        ordered.set(name, item);
      } else {
        ordered.set(name, {
          ...item,
          moved: true,
          frame: compose(transform, item.frame),
        });
      }
    }
    return {
      input: compiled,
      images: moveImages(images, transform),
      placed: ordered,
      rootTransform: transform,
      anchor: (a, measure) => compose(transform, anchor(a, measure)),
      path,
      partPath,
      courses: expanded.courses,
    };
  }
  return { input: compiled, images, placed: ordered, anchor, path, partPath, courses: expanded.courses };

  /** The parts whose lowest point comes to the floor. Where no named one is there, all of them. */
  function standing(stands: IModelInput["stands"]): readonly IModelPlacement[] {
    if (stands === false) return [];
    const named: IModelPlacement[] = [];
    if (stands !== true)
      for (const name of stands) {
        const item: IModelPlacement | undefined = ordered.get(name);
        if (item) named.push(item);
        else if (!issues.blocked.has(name))
          issues.tell("model.assembly", "reference", ["stands"], `The model has no part "${name}" to stand on.`, name);
      }
    return named.length ? named : [...ordered.values()];
  }

  function anchor(
    a: IAutoMovieModelAnchor,
    measure?: (length: number, aperture: number) => void,
  ): IAutoMovieTransform {
    return modelAnchor(
      a,
      place,
      contact,
      (): Iterable<IModelPlacement> => {
        ++surveys;
        return [...placed.values()].filter(({ element }) => !element.envelope);
      },
      copy,
      measure,
      hear,
      unknown,
    );
  }

  function unknown(id: string): number {
    const value: number | undefined = values.get(id);
    if (value === undefined)
      throw new RangeError(`Missing unknown measure ${id}`);
    reading.at(-1)?.add(id);
    return value;
  }

  /** Find the unknown measures before any part is placed for good. */
  function settle(): void {
    const unknowns: Map<string, Required<IAutoMovieModelUnknown>> = new Map();
    const paths: Map<string, Path> = new Map();
    for (const own of input.unknowns ?? []) {
      const at: Path = path(own);
      if (unknowns.has(own.id)) {
        issues.tell(
          "model.assembly",
          "duplicate",
          [...at, "id"],
          "An unknown measure needs a unique name.",
          own.id,
        );
        continue;
      }
      const min: number = Math.min(own.min, own.max);
      const max: number = Math.max(own.min, own.max);
      const stated: number = own.start ?? min + (max - min) / 2;
      const start: number = Math.max(min, Math.min(max, stated));
      if (min !== own.min || start !== stated)
        issues.tell("model.assembly", "range", at, "The start of an unknown measure lies within its range.", own.id);
      unknowns.set(own.id, { id: own.id, min, max, start });
      paths.set(own.id, at);
    }
    if (!unknowns.size) return;
    const equations = input.equations ?? [];
    const solved = solveUnknowns(
      [...unknowns.values()],
      equations.length,
      (i, at) => attempted(at, () => equationRows(equations[i]!, anchor)),
    );
    forget();
    values = solved.values;
    for (const id of solved.open) assume(paths.get(id)!, values.get(id)!,
      `No equation decides the measure ${id}, so it stays near its start.`, "State one more equation, or the measure itself.");
    for (const { id, values: rest } of solved.others) assume(paths.get(id)!, values.get(id)!,
      `The equations also hold with ${id} at ${rest.join(" and ")}. The value nearest to its start was taken.`,
      "Narrow the range or move the start to choose another one.");
  }

  /** Tell what was taken where the declaration leaves it open. */
  function assume(at: Path, value: number, reason: string, fix: string): void {
    issues.warnings.push({
      ...familyFinding("model.assembly", "range", at, value, reason, fix),
      severity: "warning",
    });
  }

  /**
   * Read what some values give and tell nothing of it. Only the parts that a changed
   * value decides are placed again.
   */
  function attempted(
    at: ReadonlyMap<string, number>, read: () => readonly number[],
  ): { rows: readonly number[] | null; reads: ReadonlySet<string> } {
    const changed: string[] = [];
    for (const [id, val] of at)
      if (val !== values.get(id)) changed.push(id);
    if (changed.length > 0 || at.size !== values.size) {
      // The solver goes on writing its own table.
      values = new Map(at);
      if (changed.length > 0) {
        for (const [part, ids] of reads)
          if (changed.some((id) => ids.has(id))) {
            placed.delete(part);
            reads.delete(part);
          }
        for (const [name, one] of named)
          if (changed.some((id) => one.reads.has(id)))
            named.delete(name);
        weigh = prepareSizingMass(input, elements, place);
      }
    }
    const errors: number = issues.errors.length;
    const warnings: number = issues.warnings.length;
    const blocked: ReadonlySet<string> = new Set(issues.blocked.keys());
    const seen: Set<string> = new Set();
    reading.push(seen);
    const rows = issues.attempt("model.assembly", [], read) ?? null;
    reading.pop();
    issues.errors.length = errors;
    issues.warnings.length = warnings;
    for (const id of issues.blocked.keys())
      if (!blocked.has(id)) issues.blocked.delete(id);
    return { rows, reads: seen };
  }

  /** Forget every trial, so that the final placement tells all it finds. */
  function forget(): void {
    placed.clear();
    named.clear();
    reads.clear();
    heard.clear();
    tried.clear();
    weigh = prepareSizingMass(input, elements, place);
  }

  function note(ids: ReadonlySet<string> | undefined): void {
    const within = reading.at(-1);
    if (within) for (const id of ids ?? []) within.add(id);
  }

  function hear(part: string, reason: string): void {
    const key: string = JSON.stringify([part, reason]);
    if (heard.has(key)) return;
    heard.add(key);
    issues.tell("model.assembly", "range", partPath(part), reason, part);
  }

  function contact(
    name: string,
    within?: IModelPlacement,
  ): IAutoMovieTransform {
    const value = contacts.get(name);
    const member = value
      ? undefined
      : within?.nested?.model.affordances.find((site) => site.id === name);
    if (member) return compose(within!.frame, member.frame);
    if (!value) throw new RangeError(`Missing contact ${name}`);
    const known = named.get(name);
    if (known) {
      note(known.reads);
      return known.frame;
    }
    if (stack.has("contact:" + name))
      throw new RangeError(`Cyclic placement through ${ring("contact:" + name)}`);
    stack.add("contact:" + name);
    const before: number = surveys;
    const seen: Set<string> = new Set();
    reading.push(seen);
    try {
      const image = images.contacts.get(name);
      const original = image && contact(image.of);
      const frame: IAutoMovieTransform = image && original
        ? mirrorFrame(
            original,
            image.mirror,
            mirrorAxis(original, image.mirror.normal),
          )
        : anchor(value.at);
      if (surveys === before) named.set(name, { frame, reads: seen });
      return frame;
    } finally {
      stack.delete("contact:" + name);
      reading.pop();
      note(seen);
    }
  }

  /** The parts and contacts being placed from one of them on, closed by it again. */
  function ring(from: string): string {
    const open: readonly string[] = [...stack];
    return [...open.slice(open.indexOf(from)), from]
      .map((entry) => entry.replace(/^part:/, "").replace(/^contact:/, "contact "))
      .join(", ");
  }

  function place(name: string): IModelPlacement {
    if (issues.blocked.has(name)) throw issues.lost(name);
    const owner = moving.owner.get(name);
    if (owner && owner !== name && !placed.has(owner)) try {
      place(owner);
    } catch (error) {
      throw leave(name, error, issues.errors.length);
    }
    const known: IModelPlacement | undefined = placed.get(name);
    if (known) {
      if (!known.forms.length)
        throw new RangeError(`Reference to vanished part ${name}`);
      note(reads.get(name));
      return known;
    }
    const element: IAutoMovieModelElement | undefined = elements.get(name);
    if (issues.blocked.has(name)) throw issues.lost(name);
    if (!element) throw new RangeError(`Missing part ${name}`);
    if (stack.has("part:" + name)) {
      issues.tell(
        "model.assembly",
        "cycle",
        partPath(name),
        `Cyclic placement through ${ring("part:" + name)}.`,
        name,
      );
      throw issues.block(name, issues.errors.length - 1);
    }
    stack.add("part:" + name);
    const from: number = issues.errors.length;
    const seen: Set<string> = new Set();
    reading.push(seen);
    try {
      const item: IModelPlacement = buildOne(name, element, indices.get(name)!);
      // What moves with this part stands where its values put it.
      for (const id of [name, ...(moving.groups.get(name) ?? [])])
        reads.set(id, seen);
      return item;
    } catch (error) {
      // A frame that was read from it goes with it.
      if (placed.delete(name)) named.clear();
      throw leave(name, error, error === issues ? from : issues.errors.length);
    } finally {
      stack.delete("part:" + name);
      reading.pop();
      note(seen);
    }
  }

  /** Leave a part out for the first finding from `from` on, unless an earlier one has done so. */
  function leave(name: string, error: unknown, from: number): LeftOut {
    if (issues.blocked.has(name)) return issues.lost(name);
    issues.collect(error, "model.assembly", [...partPath(name), "shape"]);
    return issues.block(name, from);
  }

  function buildOne(
    name: string,
    element: IAutoMovieModelElement,
    index: number,
  ): IModelPlacement {
    const image = images.parts.get(name);
    if (image) {
      const source = place(image.of);
      if (source.nested || source.bend || source.formed || source.element.shape.type === "skin" ||
        bends.has(name) || formings.has(name))
        throw new RangeError("A mirror image needs one rigid element.");
      const mirroredBinding: IModelPartBinding | undefined =
        source.binding === undefined
          ? undefined
          : {
              ...source.binding,
              ...(source.binding.attachedBone !== null &&
                source.binding.attachedBone !== undefined && {
                  attachedBone:
                    image.mirror.contacts.get(source.binding.attachedBone) ??
                    source.binding.attachedBone,
                }),
            };
      const item: IModelPlacement = {
        ...source,
        element: { ...source.element, id: name },
        ...(mirroredBinding !== undefined && { binding: mirroredBinding }),
        frame: mirrorFrame(source.frame, image.mirror, "x"),
        forms: source.forms.map(mirrorForm),
        image,
      };
      placed.set(name, item);
      return item;
    }
    const binding: IModelPartBinding | undefined = input.partBindings?.[index];
    const link = connections.get(name);
    let shape: IAutoMovieModelShape = resolve(element.shape);
    if ((shape.type === "strut" || shape.type === "path") && shape.surfaceEnds)
      shape = terminateSpan(shape, place, { issues, path: [...partPath(name), "shape"] });
    const weight = sizingWeight(shape);
    if (weight) {
      const mass = weigh(weight);
      if (
        element.massPer ||
        (element.mass !== undefined &&
        element.mass !== mass)
      )
        issues.tell("model.assembly", "range", ["parts", index, element.massPer ? "massPer" : "mass"],
          "The stated mass differs from the mass that gives the solid its size", mass);
      const { massPer: _massPer, ...rest } = element;
      if (shape.type === "strut")
        shape = { ...shape, radius: { ...weight, mass } };
      else if (shape.type === "extrusion")
        shape = weighedExtrusion(shape, mass);
      element = { ...rest, mass };
    }
    const draw: (() => IModelForm) | undefined = scattered(name, shape, index);
    if (draw) {
      if (link || (input.physics &&
        !element.drawn) || element.mass !== undefined || element.massPer ||
        element.density !== undefined || element.share !== undefined) {
        issues.tell(
          "model.assembly",
          "unsupported",
          ["parts", index],
          "Scattered copies are a drawing placed by its own bearing, without independent mass",
          name,
        );
        element = { ...massless(element), drawn: true };
      }
      const { frame, ...drawing } = draw();
      const item: IModelPlacement = {
        element,
        forms: [{ ...drawing, frame: identity() }],
        frame,
      };
      placed.set(name, item);
      return item;
    }
    if (shape.type === "strap" || shape.type === "drape") {
      if (link) issues.tell("model.assembly", "unsupported", path(link),
        `Wrapped part ${name} already determines its placement`, name);
      const own: Path = ["parts", index, "shape"];
      const tell: TellWrap = (kind, field, reason, value, ordinal) =>
        issues.tell(
          "model.assembly",
          kind,
          ordinal === undefined ? [...own, field] : [...own, field, "anchors", ordinal],
          reason,
          value ?? null,
        );
      let forms: readonly IModelForm[];
      if (shape.type === "drape")
        forms = drapeForms(shape, place, anchor, tell);
      else if ("over" in shape) {
        if ("round" in shape)
          tell("conflict", "round", "A strap states one way: round a part in a plane, or over parts. It is drawn over them.", name);
        // What a strap cannot lie on is left out, and it lies on the rest.
        forms = overForms(shape,
          (id, i) => issues.attempt("model.assembly", [...own, "over", "parts", i], () => place(id)),
          (at, i) => issues.attempt("model.assembly", [...own, "over", "anchors", i], () => anchor(at)), tell);
        if (issues.blocked.has(name)) throw issues.lost(name);
      } else forms = strapForms(shape, place, anchor, tell);
      const item: IModelPlacement = { element, forms, frame: identity() };
      placed.set(name, item);
      return item;
    }
    if (shape.type === "skin") {
      if (link) issues.tell("model.assembly", "unsupported", path(link),
        `Skin ${name} lies over the parts it follows, so its connection places nothing`, name);
      if (weighs(element)) {
        issues.tell(
          "model.assembly",
          "unsupported",
          ["parts", index],
          `Skin ${name} cannot carry mass`,
          name,
        );
        element = massless(element);
      }
      const item: IModelPlacement = {
        element,
        forms: [skinForm(shape, place, anchor)],
        frame: identity(),
      };
      placed.set(name, item);
      return item;
    }
    const nested = shape.type === "assembly"
      ? input.assemblies?.[index]
      : undefined;
    if (shape.type === "assembly" && !nested)
      throw new RangeError(`Assembly ${name} requires its own resolved mass source`);
    if (nested && weighs(element)) {
      issues.tell(
        "model.assembly",
        "unsupported",
        ["parts", index],
        `Assembly ${name} requires its own resolved mass source`,
        name,
      );
      element = massless(element);
    }
    let clear = shape.type === "strut" ? shape.clear : link?.clear;
    const clearPath: Path = link
      ? [...path(link), "clear"]
      : ["parts", index, "shape", "clear"];
    if (shape.type === "strut" && shape.clear) {
      if (shape.vanish) {
        issues.tell(
          "model.assembly",
          "unsupported",
          clearPath,
          "A vanishing strut cannot set clearance",
          name,
        );
        clear = undefined;
      }
      const { clear: _clear, ...bar } = shape;
      shape = bar;
    }
    const forms: readonly IModelForm[] = binding?.geometry !== undefined
      ? directForms(binding.geometry, index)
      : nested
        ? nestedForms(nested, element.envelope, (reason) =>
            issues.tell(
              "model.assembly",
              "unsupported",
              ["parts", index, "shape", "model"],
              reason,
              name,
            ),
          )
        : build(shape, !!input.physics && !element.drawn, index);
    const stated = bends.get(name);
    const bend = stated &&
      issues.attempt("model.bend", path(stated), () => bendModel(stated, shape, forms));
    const forming = formings.get(name);
    const formed = forming &&
      issues.attempt("model.assembly", [...path(forming), "rows"], () =>
        reshapeModelForms(forming, shape, forms, path(forming), issues, resolve,
          (other) => build(other, false, index)),
      );
    if (stated || forming) tried.add(name);
    let initialFrame: IAutoMovieTransform = identity();
    if (binding?.transform) {
      const collector: AutoMovieGeometryViolationCollector =
        new AutoMovieGeometryViolationCollector();
      validateTransformScalars({
        transform: binding.transform,
        path: "$input.transform",
        label: "model part transform",
        collector,
      });
      const check = collector.toValidation();
      if (check.success) {
        initialFrame = binding.transform;
      } else {
        for (const error of check.errors) {
          issues.tell(
            "model.assembly",
            "range",
            ["parts", index, ...findingSegments(error.path)],
            error.reason,
            typeof error.value === "number" || typeof error.value === "string"
              ? error.value
              : null,
          );
        }
      }
    }
    let wasMoved: true | undefined;
    const item: IModelPlacement = {
      ...(bend && { bend }),
      ...(formed && { formed: true }),
      ...(nested && { nested }),
      ...(binding !== undefined && { binding }),
      element: shape === element.shape ? element : { ...element, shape },
      ...(element.shape.type === "extrusion" && element.shape.wall && { wall: element.shape.wall.thickness }),
      forms: formed ?? forms,
      frame: initialFrame,
    };
    if (link) {
      if (
        shape.type === "strut" ||
        shape.type === "plate" ||
        shape.type === "oval" ||
        link.child.axes === "model"
      )
        throw new RangeError(`Part ${name} already determines its own placement`);
      const parent = modelPartName(link.parent.part);
      if (parent !== null && elements.get(parent)?.shape.type === "skin")
        throw new RangeError(`Skin ${parent} cannot carry a connection`);
      const target: IAutoMovieTransform = anchor(link.parent);
      const own: IAutoMovieTransform = modelAnchor(
        link.child,
        (id: string): IModelPlacement => id === name ? item : place(id),
        contact,
        () => [item],
        undefined,
        undefined,
        hear,
        unknown,
      );
      item.frame = compose(target, invertFrame(own));
      wasMoved = true;
    }
    if (!link && shape.type !== "strut" && shape.type !== "plate" && shape.type !== "oval" &&
      shape.type !== "path" && shape.type !== "convex" && shape.type !== "loft") {
      const copiedFrame: IAutoMovieTransform | undefined = copy(element, anchor);
      if (copiedFrame !== undefined) {
        item.frame = copiedFrame;
        wasMoved = true;
      }
    }
    const finalItem: IModelPlacement = wasMoved ? { ...item, moved: true } : item;
    const members = moving.groups.get(name);
    if (!members || !clear) {
      placed.set(name, finalItem);
      return finalItem;
    }
    // Resolve obstacles outside the temporary frames of a hanging group. One that is
    // left out blocks nothing.
    const parts = clear.parts.filter((obstacle, i) =>
      issues.attempt("model.assembly", [...clearPath, "parts", i], () =>
        place(modelPartName(obstacle)!),
      ),
    );
    const kept = { ...clear, parts };
    if (issues.blocked.has(name)) throw issues.lost(name);
    placed.set(name, finalItem);
    const group: IModelPlacement[] = [finalItem];
    for (const id of members) {
      try {
        group.push(place(id));
      } catch (error) {
        if (!(error instanceof
          LeftOut))
          issues.collect(error, "model.assembly", clearPath);
      }
    }
    // A group without a shift stands where its connections put it, and the finding says so.
    const delta = issues.attempt("model.assembly", clearPath, (): IAutoMovieVector3 => {
      const shift = parts.length ? modelClearance(group, kept, place) : { x: 0, y: 0, z: 0 };
      // A clearance offset can overflow to Infinity.
      if (Math.abs(shift.y) === Infinity)
        throw new RangeError("No finite placement for hanging parts");
      return shift;
    });
    if (delta) {
      for (const child of group)
        child.frame =
          { ...child.frame, translation: add(child.frame.translation, delta) };
      // What was read of the group before stands where the group hung then.
      named.clear();
    }
    return finalItem;
  }

  function directForms(
    geometry: NonNullable<IModelPartBinding["geometry"]>,
    index: number,
  ): readonly IModelForm[] {
    if (geometry.type === "primitive") {
      const collector: AutoMovieGeometryViolationCollector =
        new AutoMovieGeometryViolationCollector();
      validateExtents(geometry.shape, "$input.shape", collector);
      const report = collector.toValidation();
      if (!report.success) {
        for (const error of report.errors)
          issues.tell(
            "model.assembly",
            "range",
            ["parts", index, "geometry", ...findingSegments(error.path)],
            error.reason,
            typeof error.value === "number" || typeof error.value === "string"
              ? error.value
              : null,
          );
        throw issues;
      }
    } else if (geometry.type === "bicubic-atlas") {
      const admitted = admitBicubicAtlas(geometry);
      for (const warning of admitted.warnings ?? [])
        issues.warn(
          "model.assembly",
          "range",
          ["parts", index, "geometry", ...findingSegments(warning.path)],
          warning.reason,
          typeof warning.value === "number" || typeof warning.value === "string"
            ? warning.value
            : null,
          warning.fix,
        );
      if (!admitted.success) {
        for (const error of admitted.errors)
          issues.tell(
            "model.assembly",
            "range",
            ["parts", index, "geometry", ...findingSegments(error.path)],
            error.reason,
            typeof error.value === "number" || typeof error.value === "string"
              ? error.value
              : null,
          );
        if (admitted.errors.some((error) => error.path === "$input"))
          throw issues;
      }
    }
    const base: IAutoMovieTransform = identity();
    return [
      {
        geometry,
        frame: base,
        volume: 0,
        centroid: base.translation,
        unit: { x: 0, y: 0, z: 0 },
        inertiaRotation: base.rotation,
      },
    ];
  }


  function weighs(
    { mass, massPer, share, density }: IAutoMovieModelElement,
  ): boolean {
    return mass !== undefined ||
      !!massPer ||
      share !== undefined ||
      density !== undefined;
  }

  function massless(
    { mass: _mass, massPer: _massPer, share: _share, density: _density, ...element }: IAutoMovieModelElement,
  ): IAutoMovieModelElement {
    return element;
  }

  /** What draws a shape whose copies another part or an axis bears. */
  function scattered(
    name: string,
    shape: IAutoMovieModelShape,
    index: number,
  ): (() => IModelForm) | undefined {
    if (shape.type !== "pattern" || !("element" in shape)) return undefined;
    const { element, rule } = shape;
    return rule.type === "scatter"
      ? () =>
          scatteredForm(
            name,
            rule,
            build(element, false, index),
            place,
            anchor,
            (reason) =>
              issues.tell(
                "model.pattern",
                "range",
                ["parts", index, "shape", "rule"],
                reason,
                name,
              ),
          )
      : undefined;
  }

  function resolve(shape: IAutoMovieModelShape): IAutoMovieModelShape {
    const point = (p: IAutoMovieModelPoint): IAutoMovieVector3 => "part" in p
      ? anchor(p).translation
      : p;
    const end = (p: IAutoMovieModelAnchor): IAutoMovieModelAnchor => ({
      part: null,
      offset: anchor(p).translation,
    });
    const ring = (
      items: readonly IAutoMovieModelOutlinePoint[],
    ): readonly IAutoMovieModelOutlinePoint[] =>
      mirrorOutline(items.map((p) => "part" in p ? point(p) : p));
    const section = (
      row: IAutoMovieModelShapeLoft.Section,
    ): IAutoMovieModelShapeLoft.Section => "radius" in row
      ? row
      : row.map(point);
    switch (shape.type) {
      case "pattern": {
        if (!("element" in shape)) {
          const { rule } = shape;
          if (rule.type !== "strings") return shape;
          const { panel } = rule;
          return {
            ...shape,
            rule: {
              ...rule,
              panel: "outline" in panel
                ? {
                    ...panel,
                    outline: ring(panel.outline),
                    ...(panel.holes && { holes: panel.holes.map(ring) }),
                  }
                : { ...panel, sections: panel.sections.map(section) },
            },
          };
        }
        const element: IAutoMovieModelShape = resolve(shape.element);
        if (shape.rule.type !== "lattice") return { ...shape, element };
        const { fill, loose } = shape.rule;
        return {
          ...shape,
          element,
          rule: {
            ...shape.rule,
            fill: "outline" in fill
              ? {
                  ...fill,
                  outline: ring(fill.outline),
                  ...(fill.holes && { holes: fill.holes.map(ring) }),
                }
              : fill,
            ...(loose && { loose: loose.map(ring) }),
          },
        };
      }
      case "torus": {
        const winds = shape.winds;
        if (!winds?.after?.length) return shape;
        if (new Set(winds.after).size !== winds.after.length)
          throw new RangeError("Repeated rope deduction");
        let length = winds.length;
        for (const id of winds.after) {
          const { element, forms } = place(id);
          const geometry = forms[0]!.geometry;
          if (element.shape.type === "torus")
            length -= torusPlan(element.shape).length;
          else if (
            element.shape.type === "strut" &&
            geometry.type === "primitive" &&
            "height" in geometry.shape
          )
            length -= geometry.shape.height;
          else throw new RangeError(`Rope length requires a strut or torus at ${id}`);
        }
        return { ...shape, winds: { length, turns: winds.turns } };
      }
      case "strut":
      case "oval":
      case "plate":
        return {
          ...shape,
          from: end(shape.from),
          to: end(shape.to),
        };
      case "convex":
        return { ...shape, points: shape.points.map(point) };
      case "path":
        return {
          ...shape,
          points: shape.points.map((p) =>
            "center" in p || "bow" in p ? p : point(p),
          ),
        };
      case "extrusion":
      case "sheet": {
        const holes = shape.holes ? { holes: shape.holes.map(ring) } : {};
        return shape.type === "sheet"
          ? { ...shape, outline: ring(shape.outline), ...holes }
          : laid({ ...shape, outer: ring(shape.outer), ...holes });
      }
      case "loft": {
        const ordered = orderLoft(shape);
        return {
          ...ordered,
          outer: ordered.outer.map(section),
          ...(ordered.inner ? { inner: ordered.inner.map(section) } : {}),
          ...(ordered.holes ? { holes: ordered.holes.map((hole) => hole.map(section)) } : {}),
        };
      }
      case "assembly":
      case "bar":
      case "blade":
      case "box":
      case "capsule":
      case "cone":
      case "cylinder":
      case "dome":
      case "drape":
      case "ellipsoid":
      case "mesh":
      case "revolution":
      case "ring":
      case "skin":
      case "sphere":
      case "stone":
      case "strap":
      case "tube":
        return shape;
    }
  }
}

/** Draw out the wall of an extrusion whose outline has its last size. */
function laid(
  shape: IAutoMovieModelShapeExtrusion,
): IAutoMovieModelShapeExtrusion {
  return shape.course || shape.weight ? shape : extrusionRings(shape);
}

type Path = readonly (string | number)[];
