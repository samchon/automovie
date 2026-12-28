import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../../session";
import { finding } from "../../diagnostics/finding";
import { equalValues } from "../equalValues";
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import type { IRootEdit } from "./IRootEdit";
import type { InputKinds } from "./InputKinds";
import { admitRoot } from "./admitRoot";
import { indexEditedForest } from "./indexEditedForest";
import { indexForest } from "./indexForest";
import { matchesRoot } from "./matchesRoot";
import { rootKey } from "./rootKey";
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
): IAutoMovieResult<IForest, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, IForest> {
  const replace: boolean = Array.isArray(change);
  const batch: IAutoMovieCompilerEdit = replace
    ? { add: change as readonly IAutoMovieDeclaration[] }
    : change as IAutoMovieCompilerEdit;
  let roots: Map<string, IRoot> | undefined = replace ? new Map() : undefined;
  let admissions:
    | Map<string, readonly IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[]>
    | undefined = replace && prior.admissions.size > 0 ? new Map() : undefined;
  const setAdmission = (
    key: string,
    items: readonly IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  ): void => {
    admissions ??= replace ? new Map() : new Map(prior.admissions);
    admissions.set(key, items);
  };
  const clearAdmission = (key: string): void => {
    if (admissions !== undefined) admissions.delete(key);
    else if (!replace && prior.admissions.has(key)) {
      admissions = new Map(prior.admissions);
      admissions.delete(key);
    }
  };
  const edits: IRootEdit[] = [];
  let deltaBytes: number = 0;
  const touched: Map<string, readonly IAutoMovieCompilerLocation[]> = new Map();
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  const told: typeof errors = [];
  const known: InputKinds = new WeakMap();
  for (const op of ["add", "update", "remove"] as const) {
    const items: readonly Pick<IAutoMovieDeclaration, "id" | "type">[] = batch[op] ??
      [];
    for (let index: number = 0; index < items.length; ++index) {
      const item: Pick<IAutoMovieDeclaration, "id" | "type"> = items[index]!;
      const path: (string | number)[] = replace ? [index] : [op, index];
      const before: number = errors.length;
      const admitted = admitRoot(item, path, errors, prior.brands, known);
      const owner = admitted ? item : statedName(item);
      if (!owner) continue;
      const key: string = rootKey(prior.kinds, owner);
      const existing: IRoot | undefined = prior.roots.get(key);
      const candidate: IAutoMovieDeclaration | undefined = !admitted || op === "remove"
        ? undefined
        : batch[op]![index]!;
      const next: IRoot | undefined = candidate === undefined
        ? undefined
        : existing !== undefined &&
            existing.clean &&
            matchesRoot(existing, candidate, prior.brands, known)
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
        ?? (op === "add" && !replace ? existing?.node.sources : undefined);
      touched.set(key, sources);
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
          setAdmission(key, rootErrors);
        }
      } else if (!next) {
        clearAdmission(key);
        if (replace) roots!.delete(key);
        else if (existing !== undefined) {
          roots ??= new Map(prior.roots);
          roots.delete(key);
          edits.push({ key, before: existing });
          deltaBytes -= existing.bytes;
        }
      } else {
        const kept: IRoot = existing && unchanged(existing, next) ? existing : next;
        if (rootTold.length > 0) setAdmission(key, rootTold);
        else clearAdmission(key);
        if (replace) {
          roots!.set(key, kept);
        } else if (kept !== existing) {
          roots ??= new Map(prior.roots);
          roots.set(key, kept);
          edits.push({ key, ...(existing && { before: existing }), after: kept });
          deltaBytes += kept.bytes - (existing?.bytes ?? 0);
        }
      }
    }
  }
  const nextAdmissions: IForest["admissions"] = admissions ?? prior.admissions;
  const admissionsSame: boolean =
    nextAdmissions === prior.admissions ||
    sameAdmissions(prior.admissions, nextAdmissions);
  const finalAdmissions: IForest["admissions"] = admissionsSame
    ? prior.admissions
    : nextAdmissions;
  const rootsSame: boolean = replace
    ? isSameOrder(prior.roots, roots!)
    : roots === undefined;
  const value: IForest = rootsSame
    ? admissionsSame
      ? prior
      : {
          kinds: prior.kinds,
          ...(prior.brands && { brands: prior.brands }),
          stamp,
          changedAt: prior.changedAt,
          revision: prior.revision + 1,
          roots: prior.roots,
          collections: prior.collections,
          bytes: prior.bytes,
          admissions: finalAdmissions,
          overlays: new Map(),
          used: 0,
        }
    : replace
      ? indexForest(prior, roots!, stamp, finalAdmissions)
      : indexEditedForest(prior, roots!, edits, deltaBytes, stamp, finalAdmissions);
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}

/** Whether two admission-finding maps hold identical findings for every root key. */
function sameAdmissions(
  before: IForest["admissions"],
  after: IForest["admissions"],
): boolean {
  if (before.size !== after.size) return false;
  for (const [key, items] of before) {
    const other = after.get(key);
    if (other === undefined || !equalValues(items, other)) return false;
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
): boolean {
  if (before.size !== after.size) return false;
  const old: MapIterator<IRoot> = before.values();
  for (const root of after.values())
    if (old.next().value !== root) return false;
  return true;
}

/** The fields of a root hold everything inside it, and equal fields are one object. */
function unchanged(existing: IRoot, next: IRoot): boolean {
  if (existing.node.type !== next.node.type) return false;
  if (existing.node.fields.size !== next.node.fields.size) return false;
  for (const [name, field] of next.node.fields)
    if (existing.node.fields.get(name) !== field) return false;
  return existing.positions === next.positions;
}
