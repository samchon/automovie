import type {
  IAutoMovieModelElement,
  IAutoMovieModelShape,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import { modelPartName } from "./modelPartName";

/**
 * Find `drawn: true` part ids that contribute no mass, carry no structural anchor,
 * connection, joint, site, line, wrap, skin, bend, forming, or fit dependency, and
 * therefore need no display mesh tessellation during structural-only compilation.
 *
 * Returns an empty set when the model uses `stands`, `origin`, or `clear` (which
 * measure the aggregate bounding extent of all placed parts).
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
  if (element.shape.type === "assembly") return false;
  return true;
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
