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
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partWheel",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partFastener",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partWrench",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partJack",
  "models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.partPlatform",
]);

/** Minimal explicit inputs for part builders that require parameters beyond a single discriminant. */
const REQUIRED_PART_INPUTS: Readonly<Record<string, () => unknown>> = {
  "models/animals/domestic/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.part":
    () => ({ withersHeight: 1.5, girth: 1.8, massKg: 450 }),
  "models/animals/equid/AutoMovieArchetypeLoadMount.ts#AutoMovieArchetypeLoadMount.part":
    () => ({ halfSpan: 0.2, padLength: 0.3 }),
};

/**
 * Collect every committed part family recorded in `archetypeInventory.json`
 * through the package's public root exports.
 *
 * Missing exports or methods emit a failing subject rather than being skipped,
 * and a selected variant build is never retried with `fn()` on exception.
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
    const fn: unknown =
      typeof ownerNs === "object" && ownerNs !== null
        ? (ownerNs as Readonly<Record<string, unknown>>)[entry.method]
        : undefined;

    if (typeof fn !== "function") {
      subjects.push({
        key,
        owner: entry.owner,
        target: entry.target,
        ...(entry.sameDetailReason === undefined
          ? {}
          : { sameDetailReason: entry.sameDetailReason }),
        build: (): IAutoMoviePart => {
          throw new Error(
            `Missing public export ${entry.exportName}.${entry.method} for ${key}`,
          );
        },
      });
      continue;
    }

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
  if (explicit !== undefined) return assertPart(key, fn(explicit()));

  const discriminant: Record<string, string | boolean> =
    pickDiscriminant(entry.variants);
  if (Object.keys(discriminant).length > 0)
    return assertPart(key, fn(discriminant));
  return assertPart(key, fn());
}

function assertPart(key: string, value: unknown): IAutoMoviePart {
  if (isPart(value)) return value;
  throw new Error(`Expected IAutoMoviePart from ${key}, got ${typeof value}`);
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
