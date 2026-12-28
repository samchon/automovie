import type { IAutoMoviePart } from "@automovie/interface";

import * as Archetypes from "../../../index";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { readArchetypeMigration } from "./readArchetypeMigration";

/** Standalone composable part builders whose method name is not `"part"`. */
const EXTRA_PART_KEYS: ReadonlySet<string> = new Set([
  "environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCarPart",
  "models/architecture/building/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.doubleSwing",
  "models/architecture/interior/AutoMovieArchetypeMixer.ts#AutoMovieArchetypeMixer.compose",
  "models/vehicles/land/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.compose",
]);

/** Minimal explicit inputs for part builders that require parameters beyond a discriminant. */
const REQUIRED_PART_INPUTS: Readonly<Record<string, () => unknown>> = {
  "models/animals/domestic/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.part":
    () => ({ withersHeight: 1.5, girth: 1.8, massKg: 450 }),
  "models/animals/equid/AutoMovieArchetypeLoadMount.ts#AutoMovieArchetypeLoadMount.part":
    () => ({ halfSpan: 0.2, padLength: 0.3 }),
};

/**
 * Collect every committed part family recorded in `archetypeInventory.json`
 * through the package's public root exports.
 */
export function collectCommittedPartFamilies(): readonly IPartDetailCheck.ISubject[] {
  const { inventory } = readArchetypeMigration();
  const root: Readonly<Record<string, unknown>> = Archetypes as Readonly<
    Record<string, unknown>
  >;
  const subjects: IPartDetailCheck.ISubject[] = [];

  for (const entry of inventory) {
    if (entry.classification === "retired" || entry.method === null) continue;
    const key: string = `${entry.module}#${entry.exportName}.${entry.method}`;
    const isModelPart: boolean =
      entry.module.startsWith("models/") &&
      !entry.module.startsWith("models/core/") &&
      entry.method === "part";
    if (!isModelPart && !EXTRA_PART_KEYS.has(key)) continue;

    const ownerNs: unknown = root[entry.exportName];
    if (typeof ownerNs !== "object" || ownerNs === null) continue;
    const fn: unknown = (ownerNs as Readonly<Record<string, unknown>>)[
      entry.method
    ];
    if (typeof fn !== "function") continue;

    subjects.push({
      key,
      owner: entry.owner,
      target: entry.target,
      ...(entry.sameDetailReason === undefined
        ? {}
        : { sameDetailReason: entry.sameDetailReason }),
      build: (): IAutoMoviePart =>
        invokePart(
          key,
          fn as (input?: unknown) => IAutoMoviePart,
          entry,
        ),
    });
  }
  return subjects;
}

function invokePart(
  key: string,
  fn: (input?: unknown) => IAutoMoviePart,
  entry: IArchetypeMigrationEntry,
): IAutoMoviePart {
  const explicit: (() => unknown) | undefined = REQUIRED_PART_INPUTS[key];
  if (explicit !== undefined) return fn(explicit());

  const discriminant: Record<string, string | boolean> =
    pickDiscriminant(entry.variants);
  if (Object.keys(discriminant).length > 0) {
    try {
      const part: IAutoMoviePart = fn(discriminant);
      if (isPart(part)) return part;
    } catch {
      // Fall through to zero-argument default when the discriminant field is optional or paired.
    }
  }
  const part: IAutoMoviePart = fn();
  if (isPart(part)) return part;
  return fn(discriminant);
}

function pickDiscriminant(
  variants: readonly string[],
): Record<string, string | boolean> {
  const keys: readonly string[] = ["kind", "variant", "model", "form", "shape"];
  for (const preferred of keys) {
    const hit: string | undefined = variants.find((v) =>
      v.startsWith(`${preferred}=`),
    );
    if (hit !== undefined) {
      const val: string = hit.slice(preferred.length + 1);
      if (val !== "specimen") return { [preferred]: val };
    }
  }
  return {};
}

function isPart(value: unknown): value is IAutoMoviePart {
  if (typeof value !== "object" || value === null) return false;
  const type: unknown = (value as { readonly type?: unknown }).type;
  return (
    type === "leaf" ||
    type === "frame" ||
    type === "import" ||
    type === "assembly"
  );
}
