import type { IAutoMoviePart } from "@automovie/interface";

import * as Archetypes from "../../../index";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";
import type { IPartChoice } from "./IPartChoice";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { PART_CHOICE_INPUTS } from "./PART_CHOICE_INPUTS";
import { createPartChoices } from "./createPartChoices";
import { readArchetypeMigration } from "./readArchetypeMigration";

/** Standalone composable part builders whose method name is not `"part"`. */
const EXTRA_PART_KEYS: ReadonlySet<string> = new Set([
  "environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCarPart",
  "models/architecture/building/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.doubleSwing",
  "models/architecture/interior/AutoMovieArchetypeMixer.ts#AutoMovieArchetypeMixer.compose",
  "models/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.create",
  "models/music/AutoMovieArchetypeKeyBank.ts#AutoMovieArchetypeKeyBank.create",
  "models/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.create",
  "models/vehicles/land/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.compose",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partWheel",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partFastener",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partWrench",
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partJack",
  "models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.partPlatform",
  "models/weapons/AutoMovieArchetypeStageCarriage.ts#AutoMovieArchetypeStageCarriage.create",
]);

/** Minimal explicit inputs for part builders that require parameters beyond a single discriminant. */
const REQUIRED_PART_INPUTS: Readonly<Record<string, () => object>> = {
  "models/animals/domestic/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.part":
    () => ({ withersHeight: 1.5, girth: 1.8, massKg: 450 }),
  "models/animals/equid/AutoMovieArchetypeLoadMount.ts#AutoMovieArchetypeLoadMount.part":
    () => {
      // The bare frame has no drawable geometry. Exercise both load sockets.
      const pack = (kg: number) => Archetypes.AutoMovieArchetypeLoadMount.loadBox({
        length: 0.45,
        height: 0.35,
        thickness: 0.2,
        kg,
      });
      return { halfSpan: 0.28, padLength: 0.55, leftLoad: pack(12), rightLoad: pack(18) };
    },
  "models/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.create":
    () => ({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 3.5 }),
  "models/music/AutoMovieArchetypeKeyBank.ts#AutoMovieArchetypeKeyBank.create":
    () => ({
      bedWidth: 0.3,
      bedDepth: 0.15,
      keyPart: Archetypes.AutoMovieArchetypeKeyBank.key({
        width: 0.02,
        height: 0.015,
        length: 0.1,
        stroke: 0.008,
        kg: 0.01,
      }),
      keys: [
        { key: "k0", x: -0.05 },
        { key: "k1", x: 0.05 },
      ],
    }),
  "models/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.create":
    () => ({
      bladeLength: 0.09,
      bladeWidth: 0.016,
      thickness: 0.003,
      shankLength: 0.06,
      ringBore: 0.022,
      rimWidth: 0.006,
      opening: 45,
    }),
  "models/weapons/AutoMovieArchetypeStageCarriage.ts#AutoMovieArchetypeStageCarriage.create":
    () => {
      const wheel = Archetypes.AutoMovieArchetypeStageCarriage.wheel({
        radius: 0.45,
        boreRadius: 0.02,
        width: 0.06,
      });
      return {
        track: 0.9,
        axleRadius: 0.02,
        chassisWidth: 0.5,
        chassisHeight: 0.25,
        chassisLength: 1.0,
        cradleHeight: 0.2,
        cradleLength: 0.7,
        elevationRange: [-10, 30] as const,
        wheelRadius: 0.45,
        wheelWidth: 0.06,
        leftWheel: wheel,
        rightWheel: wheel,
      };
    },
};

/**
 * Collect every choice of each committed part family recorded in
 * `archetypeInventory.json` through the package's public root exports.
 *
 * The choices of a family follow its public type, one input at a time. Missing
 * exports or methods emit a failing subject rather than being skipped, and a
 * selected choice is never retried with `fn()` on exception.
 */
export function collectCommittedPartFamilies(): readonly IPartDetailCheck.ISubject[] {
  const { inventory } = readArchetypeMigration();
  const choicesOf = createPartChoices();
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

    const family = {
      key,
      owner: entry.owner,
      target: entry.target,
    };
    if (typeof fn !== "function") {
      subjects.push({
        ...family,
        build: (): IAutoMoviePart => {
          throw new Error(
            `Missing public export ${entry.exportName}.${entry.method} for ${key}`,
          );
        },
      });
      continue;
    }

    for (const { name, input, varies } of choicesOf({
      module: entry.module,
      exportName: entry.exportName,
      method: entry.method,
    })) {
      const reason: string | undefined = sameDetailReasonOf(entry.sameDetailReason, input);
      subjects.push({
        ...family,
        ...(reason === undefined ? {} : { sameDetailReason: reason }),
        choice: name,
        ...(varies === undefined ? {} : { varies }),
        build: (): IAutoMoviePart => {
          const beside = PART_CHOICE_INPUTS[entry.exportName] ?? {};
          const stated = {
            ...REQUIRED_PART_INPUTS[key]?.(),
            ...Object.assign(
              {},
              ...Object.entries(input).flatMap(([axis, value]) =>
                [beside[axis], beside[`${axis}=${value}`]]),
              beside[name],
            ) as object,
            ...input,
          };
          return assertPart(
            key,
            Object.keys(stated).length > 0
              ? (fn as (input: unknown) => unknown)(stated)
              : (fn as () => unknown)(),
          );
        },
      });
    }
  }
  return subjects;
}

/** The reason that holds for a call: that of an input it states, or that of the default. */
function sameDetailReasonOf(
  stated: IArchetypeMigrationEntry["sameDetailReason"],
  input: IPartChoice["input"],
): string | undefined {
  if (stated === undefined || typeof stated === "string") return stated;
  const axes: ReadonlySet<string> = new Set(Object.keys(stated).map((name) => name.split("=")[0]!));
  for (const [axis, value] of Object.entries(input))
    if (axes.has(axis)) return stated[`${axis}=${value}`];
  return stated["default"];
}

function assertPart(key: string, value: unknown): IAutoMoviePart {
  if (isPart(value)) return value;
  throw new Error(`Expected IAutoMoviePart from ${key}, got ${typeof value}`);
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
