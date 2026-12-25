import type {
  IAutoMovieModelElement,
  IAutoMovieModelShape,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import { modelPartName } from "./modelPartName";

/**
 * Find single-form `drawn: true` part ids that contribute no mass and carry no
 * anchor, connection, joint, site, line, bend, forming, fit, output, fragment,
 * equation, rig, physics, light, relation, or shape dependency.
 *
 * Multi-form shapes (`pattern`, `strap`, `drape`), assemblies, linear shapes
 * that can vanish (`strut`), and models using `stands`/`origin`/`clear` are
 * never skipped so part IDs, counts, and bounding extents stay invariant.
 */
export function unreferencedVisualParts(
  input: IModelInput,
): ReadonlySet<string> {
  if (input.stands || input.origin || input.clear) return new Set();
  const referenced: Set<string> = new Set();
  const mark = (name: string | null | undefined): void => {
    if (name) referenced.add(name);
  };
  for (const link of input.connections) {
    mark(modelPartName(link.parent.part));
    mark(modelPartName(link.child.part));
    for (const part of link.clear?.parts ?? []) mark(modelPartName(part));
  }
  for (const joint of input.joints) {
    mark(modelPartName(joint.at.part));
    for (const p of joint.carries) mark(p);
    collectAnchorRefs(joint, mark);
  }
  for (const site of input.sites) {
    mark(modelPartName(site.at.part));
    mark(site.materialPart);
  }
  for (const line of input.lines) {
    mark(modelPartName(line.from.part));
    mark(modelPartName(line.to.part));
    for (const pass of line.through ?? []) mark(modelPartName(pass.at.part));
  }
  for (const bend of input.bends ?? []) mark(bend.part);
  for (const forming of input.formings ?? []) mark(forming.part);
  for (const fit of input.fits ?? []) for (const p of fit.parts) mark(p);
  for (const output of input.outputs ?? []) {
    if ("part" in output.to) mark(output.to.part);
  }
  for (const fragment of input.fragments) {
    for (const p of fragment.parts) mark(p);
  }
  for (const eq of input.equations ?? []) {
    collectAnchorRefs(eq, mark);
  }
  for (const light of input.lights ?? []) {
    collectAnchorRefs(light.at, mark);
  }
  for (const relation of input.relations ?? []) {
    collectAnchorRefs(relation, mark);
  }
  if (input.rig) {
    mark(input.rig.root);
    collectAnchorRefs(input.rig, mark);
  }
  if (input.physics) {
    mark(input.physics.massPer?.part);
    for (const share of input.physics.shares ?? []) {
      for (const p of share.parts) mark(p);
    }
    if (input.physics.balance) {
      for (const p of input.physics.balance.against) mark(p);
      collectAnchorRefs(input.physics.balance.at, mark);
    }
    collectAnchorRefs(input.physics, mark);
  }
  for (const part of input.parts) {
    collectShapeRefs(part.shape, mark);
  }
  const skipped: Set<string> = new Set();
  for (const element of input.parts) {
    if (!isSkippableVisual(element, referenced)) continue;
    skipped.add(element.id);
  }
  return skipped;
}

function isSkippableVisual(
  element: IAutoMovieModelElement,
  referenced: ReadonlySet<string>,
): boolean {
  if (!element.drawn || element.envelope) return false;
  if (referenced.has(element.id)) return false;
  if (
    element.mass !== undefined ||
    element.massPer !== undefined ||
    element.share !== undefined ||
    element.density !== undefined
  )
    return false;
  switch (element.shape.type) {
    case "assembly":
    case "pattern":
    case "strap":
    case "drape":
    case "skin":
    case "strut":
    case "bar":
    case "path":
    case "plate":
      return false;
    default:
      return true;
  }
}

function collectShapeRefs(
  shape: IAutoMovieModelShape,
  mark: (name: string | null | undefined) => void,
): void {
  switch (shape.type) {
    case "strap":
      if ("round" in shape) mark(shape.round);
      if ("over" in shape) for (const p of shape.over.parts) mark(p);
      collectAnchorRefs(shape, mark);
      return;
    case "drape":
      mark(shape.round);
      collectAnchorRefs(shape, mark);
      return;
    case "skin":
      collectAnchorRefs(shape, mark);
      return;
    case "torus":
      for (const id of shape.winds?.after ?? []) mark(id);
      return;
    case "pattern":
      if ("element" in shape) collectShapeRefs(shape.element, mark);
      collectAnchorRefs(shape, mark);
      return;
    default:
      collectAnchorRefs(shape, mark);
  }
}

function collectAnchorRefs(
  value: unknown,
  mark: (name: string | null | undefined) => void,
): void {
  if (typeof value !== "object" || value === null) return;
  if (Array.isArray(value)) {
    for (const item of value) collectAnchorRefs(item, mark);
    return;
  }
  const record = value as Record<string, unknown>;
  if ("part" in record && record["part"] !== undefined) {
    const part = record["part"];
    if (typeof part === "string") mark(part);
    else if (
      typeof part === "object" &&
      part !== null &&
      "path" in part &&
      Array.isArray((part as { path: unknown }).path)
    ) {
      const head = (part as { path: unknown[] }).path[0];
      if (typeof head === "string") mark(head);
    }
  }
  for (const child of Object.values(record)) collectAnchorRefs(child, mark);
}
