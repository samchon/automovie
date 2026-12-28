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
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import type { InputKinds } from "./InputKinds";
import { admitRoot } from "./admitRoot";
import { indexForest } from "./indexForest";
import { matchesRoot } from "./matchesRoot";
import { rootKey } from "./rootKey";
import { snapshotRoot } from "./snapshotRoot";

/**
 * Make the forest after an edit. An edit that changes nothing gives back the forest that
 * was handed in.
 *
 * What is wrong with one declaration takes nothing from the others: the edit is made without
 * it, and a declaration of the same name that was accepted before stays. A row that repeats
 * a name or has none, and a source position that is none, are told and take nothing else from
 * their declaration. Of two operations on one name the first counts.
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
  const roots: Map<string, IRoot> = replace ? new Map() : new Map(prior.roots);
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
      errors.push(...told.splice(0));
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
        if (existing) roots.set(key, existing);
      } else if (!next) roots.delete(key);
      else roots.set(key, existing && unchanged(existing, next) ? existing : next);
    }
  }
  const value: IForest = isSameOrder(prior.roots, roots)
    ? prior
    : indexForest(prior, roots, stamp);
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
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
