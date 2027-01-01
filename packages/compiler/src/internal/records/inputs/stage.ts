import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
  IAutoMoviePartModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../../session";
import { finding } from "../../diagnostics/finding";
import { equalValues } from "../equalValues";
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import type { IRootEdit } from "./IRootEdit";
import type { InputKinds } from "./InputKinds";
import { admissionBytes } from "./admissionBytes";
import { admitRoot } from "./admitRoot";
import { collectionKey } from "./collectionKey";
import { indexEditedForest } from "./indexEditedForest";
import { indexForest } from "./indexForest";
import { matchesRoot } from "./matchesRoot";
import type { measureEdit } from "./measureEdit";
import { orderedIndex } from "./orderedIndex";
import { rootKey } from "./rootKey";
import { samePositions } from "./samePositions";
import { snapshotRoot } from "./snapshotRoot";

/**
 * Make the forest after an edit. An edit that changes nothing gives back the forest that
 * was handed in.
 *
 * What is wrong with one declaration takes nothing from the others: the edit is made without
 * it, and a declaration of the same name that was accepted before stays with its admission
 * findings attached until repaired or removed. A row that repeats a name or has none, and a
 * source position that is none, are told and take nothing else from their declaration. Of
 * two operations on one name the first counts.
 */
export function stage(
  prior: IForest,
  change: IAutoMovieCompilerEdit | readonly IAutoMovieDeclaration[],
  stamp: number,
  edits: IRootEdit[] = [],
  meter?: ReturnType<typeof measureEdit>,
  replaceCollection?: "part-model",
): IAutoMovieResult<IForest, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, IForest> {
  const replace: boolean = Array.isArray(change);
  const batch: IAutoMovieCompilerEdit = replace
    ? { add: change as readonly IAutoMovieDeclaration[] }
    : change as IAutoMovieCompilerEdit;
  const roots: Map<string, IRoot> | undefined = replace ? new Map() : undefined;
  const selected = replaceCollection ? new Map<string, IRoot>() : undefined;
  type Findings = NonNullable<IRoot["told"]>;
  // A replacement supplies the complete set. In an edit the first operation
  // on each name wins, so only that name's previous findings need comparison.
  let replacement: Map<string, Findings> | undefined;
  let changes: Map<string, Findings | undefined> | undefined;
  let admissionDelta: number = 0;
  function setAdmission(key: string, items?: Findings): void {
    if (replace) {
      if (items !== undefined) (replacement ??= new Map()).set(key, items);
      return;
    }
    if (!items && !prior.admissions.size) return;
    const previous = prior.admissions.get(key);
    if (previous === items || (previous && items && equalValues(previous, items, false, meter?.debit))) return;
    // A touched key has one winning edit. Account it while the old row is in hand.
    admissionDelta += (items ? admissionBytes(items, meter) : 0) -
      (previous ? admissionBytes(previous, meter) : 0);
    (changes ??= new Map()).set(key, items);
  }
  let deltaBytes: number = 0;
  const touched: Map<string, readonly IAutoMovieCompilerLocation[]> = new Map();
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  const told: typeof errors = [];
  const known: InputKinds = new WeakMap();
  for (const op of ["add", "update", "remove"] as const) {
    const items: readonly Pick<IAutoMovieDeclaration, "id" | "type">[] = batch[op] ??
      [];
    for (let index: number = 0; index < items.length; ++index) {
      meter?.debit("dependencies");
      const item: Pick<IAutoMovieDeclaration, "id" | "type"> = items[index]!;
      const path: (string | number)[] = replace || replaceCollection ? [index] : [op, index];
      const before: number = errors.length;
      const admitted = admitRoot(item, path, errors, prior.brands, known);
      const owner = admitted ?? statedName(item);
      if (!owner) continue;
      if (replaceCollection && (owner.type !== replaceCollection || !owner.id)) {
        const location = admitted && (item as IAutoMoviePartModel).location;
        errors.push(finding("range", [...path, "id"], location ? [location] : [], owner.id,
          "A non-empty part-model identifier", "Part-model identifier cannot be empty.",
          "Provide a non-empty literal id for each part-model."));
        continue;
      }
      const key: string = rootKey(prior.kinds, owner);
      const existing: IRoot | undefined = prior.roots.get(key);
      const candidate: IAutoMovieDeclaration | undefined = !admitted || op === "remove"
        ? undefined
        : item as IAutoMovieDeclaration;
      const next: IRoot | undefined = candidate === undefined
        ? undefined
        : existing !== undefined &&
            existing.clean &&
            matchesRoot(existing, candidate, prior.brands, known, owner, meter)
          ? existing
          : snapshotRoot(
              prior.kinds,
              prior.collections,
              candidate,
              path,
              errors,
              told,
              prior.brands,
              known,
              owner,
              key,
              meter,
            );
      const sound: boolean = errors.length === before;
      const rootTold: typeof errors = told.splice(0);
      const rootErrors: typeof errors = sound
        ? rootTold
        : [...errors.slice(before), ...rootTold];
      errors.push(...rootTold);
      const sources: readonly IAutoMovieCompilerLocation[] = next?.node.sources ??
        existing?.node.sources ??
        [];
      const first: readonly IAutoMovieCompilerLocation[] | undefined = touched.get(key)
        ?? (op === "add" && !replace && !replaceCollection ? existing?.node.sources : undefined);
      if (!touched.has(key)) touched.set(key, sources);
      if (first !== undefined) {
        errors.push(
          finding(
            "duplicate",
            [...path, "id"],
            [...first, ...sources],
            owner.id,
            "One operation per identity",
            "This id is already in use.",
            "Update the existing declaration or use a different id.",
          ),
        );
        continue;
      }
      if (op !== "add" && owner.type !== existing?.node.type) {
        errors.push(
          finding(
            "reference",
            [...path, "id"],
            sources,
            owner.id,
            "An existing declaration",
            "The target does not exist in this entry.",
            "Select an existing target.",
          ),
        );
        continue;
      }
      if (!sound) {
        if (existing !== undefined) {
          if (replace) roots!.set(key, existing);
          selected?.set(key, existing);
          setAdmission(key, rootErrors);
        }
      } else if (!next) {
        setAdmission(key);
        if (replace) roots!.delete(key);
        else if (existing !== undefined) {
          edits.push({ key, before: existing });
          deltaBytes -= existing.bytes;
        }
      } else {
        const kept: IRoot = existing && existing !== next && unchanged(existing, next, meter) ? existing : next;
        selected?.set(key, kept);
        setAdmission(key, rootTold.length > 0 ? rootTold : undefined);
        if (replace) {
          roots!.set(key, kept);
        } else if (kept !== existing) {
          edits.push({ key, ...(existing && { before: existing }), after: kept });
          deltaBytes += kept.bytes - (existing?.bytes ?? 0);
        }
      }
    }
  }
  let reordered = false;
  if (replaceCollection && selected) {
    const collection = prior.collections.get(collectionKey(replaceCollection));
    const order = selected.keys();
    for (const id of collection?.members.keys() ?? []) {
      meter?.debit("dependencies");
      const key = rootKey(prior.kinds, { type: replaceCollection, id });
      if (selected.has(key)) {
        if (order.next().value !== key) reordered = true;
        continue;
      }
      const before = prior.roots.get(key);
      if (!before) continue;
      setAdmission(key);
      edits.push({ key, before });
      deltaBytes -= before.bytes;
    }
  }
  let finalAdmissions = prior.admissions;
  if (changes) finalAdmissions = orderedIndex(prior.admissions, changes);
  else if (replace && (replacement || prior.admissions.size)) {
    const next = replacement ?? new Map<string, Findings>();
    if (!sameAdmissions(prior.admissions, next, meter)) finalAdmissions = orderedIndex(next);
  }
  // An incremental update keeps surviving ids in place and appends new ids.
  // Rebuild only when that would change the requested order of alternatives.
  if (reordered && selected) {
    const ordered = new Map<string, IRoot>();
    for (const [key, root] of prior.roots) {
      meter?.debit("dependencies");
      if (root.node.type !== replaceCollection) ordered.set(key, root);
    }
    for (const [key, root] of selected) ordered.set(key, root);
    const value = indexForest(prior, ordered, stamp, finalAdmissions, meter);
    return errors.length ? { success: false, value, errors } : { success: true, value };
  }
  const rootsSame: boolean = replace
    ? isSameOrder(prior.roots, roots!, meter)
    : edits.length === 0;
  if (!changes && rootsSame && finalAdmissions !== prior.admissions) {
    for (const next of finalAdmissions.values()) admissionDelta += admissionBytes(next, meter);
    for (const previous of prior.admissions.values()) admissionDelta -= admissionBytes(previous, meter);
  }
  const value: IForest = rootsSame
    ? finalAdmissions === prior.admissions
      ? prior
      : {
          kinds: prior.kinds,
          ...(prior.brands && { brands: prior.brands }),
          stamp,
          changedAt: prior.changedAt,
          revision: prior.revision,
          roots: prior.roots,
          collections: prior.collections,
          bytes: prior.bytes + admissionDelta,
          admissions: finalAdmissions,
          overlays: new Map(),
          used: 0,
        }
    : replace
      ? indexForest(prior, roots!, stamp, finalAdmissions, meter)
      : indexEditedForest(prior, edits, deltaBytes + admissionDelta, stamp, finalAdmissions);
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}

/** Whether two admission-finding maps hold identical findings for every root key. */
function sameAdmissions(
  before: IForest["admissions"],
  after: IForest["admissions"],
  meter: ReturnType<typeof measureEdit> | undefined,
): boolean {
  if (before.size !== after.size) return false;
  for (const [key, items] of before) {
    meter?.debit("dependencies");
    const other = after.get(key);
    if (other === undefined || !equalValues(items, other, false, meter?.debit)) return false;
  }
  return true;
}

/** Keep the old declaration on a refused replacement without calling a collection's accessors. */
function statedName(item: object): IAutoMovieCompilerOwner | undefined {
  if (item === null || typeof item !== "object") return undefined;
  const type: unknown = Object.getOwnPropertyDescriptor(item, "type")?.value;
  const id: unknown = Object.getOwnPropertyDescriptor(item, "id")?.value;
  return typeof type === "string" && typeof id === "string" ? { type, id } : undefined;
}

/** Whether both hold the same roots in the same order. */
function isSameOrder(
  before: ReadonlyMap<string, IRoot>,
  after: ReadonlyMap<string, IRoot>,
  meter: ReturnType<typeof measureEdit> | undefined,
): boolean {
  if (before.size !== after.size) return false;
  const old: MapIterator<IRoot> = before.values();
  for (const root of after.values()) {
    meter?.debit("dependencies");
    if (old.next().value !== root) return false;
  }
  return true;
}

/** The fields of a root hold everything inside it, and equal fields are one object. */
function unchanged(existing: IRoot, next: IRoot, meter: ReturnType<typeof measureEdit> | undefined): boolean {
  if (existing.node.type !== next.node.type) return false;
  if (existing.node.fields.size !== next.node.fields.size) return false;
  for (const [name, field] of next.node.fields) {
    meter?.debit("dependencies");
    if (existing.node.fields.get(name) !== field) return false;
  }
  return samePositions(existing, next, meter);
}
