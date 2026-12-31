import type { IAutoMovieCompilerGenerator } from "../../session";
import { readProductRig } from "../rig-reading/readProductRig";
import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import { FIGURE_KINDS } from "./FIGURE_KINDS";
import { FILM_KINDS } from "./FILM_KINDS";
import { GARMENT_KINDS } from "./GARMENT_KINDS";
import type { IRegisteredKind } from "./IRegisteredKind";
import { MODEL_KINDS } from "./MODEL_KINDS";
import { MOTION_KINDS } from "./MOTION_KINDS";
import { PART_KINDS } from "./PART_KINDS";
import type { RegisteredKinds } from "./RegisteredKinds";

/** Preserve exhaustive schema coverage without merging duplicate owner names. */
const OWNERS = [
  MODEL_KINDS, PART_KINDS, FIGURE_KINDS, GARMENT_KINDS,
  ENVIRONMENT_KINDS, MOTION_KINDS, FILM_KINDS,
] as const satisfies readonly Partial<RegisteredKinds>[];

type OwnerKeys<Owner> = Owner extends unknown ? keyof Owner : never;
type InstalledKind = keyof RegisteredKinds extends OwnerKeys<typeof OWNERS[number]>
  ? IRegisteredKind : never;

/**
 * Bind the schema and staging capabilities to the same owner for the session.
 * Generators come from `snapshotGenerator`, so their readers are already bound
 * and their rows are private to the session.
 */
export function sessionKinds(
  generators: readonly IAutoMovieCompilerGenerator[],
): ReadonlyMap<string, IRegisteredKind> {
  // Generator names take their places first, then the built-ins they leave.
  const kinds = new Map<string, InstalledKind>();
  for (const { products, rows, durability, staging } of generators) {
    for (const name in products) {
      if (!Object.hasOwn(products, name)) continue;
      const offered = products[name as keyof typeof products];
      const readers = staging && Object.hasOwn(staging, name) ? staging[name] : undefined;
      const rig = readers?.rig ?? (offered?.includes("rig") ? readProductRig : undefined);
      const builtin = builtinKind(name);
      if (builtin) {
        // A model product alone may extend a built-in declaration. The
        // built-in owner still supplies the schema and its staging readers.
        kinds.set(name, kinds.has(name) || readers || rig
          ? { ...builtin, bind: conflict(name) }
          : builtin);
        continue;
      }
      const binding: IAutoMovieCompilerGenerator.IStaging = {
        ...readers,
        ...(rig && { rig }),
      };
      const tier = durability && Object.hasOwn(durability, name) ? durability[name] : undefined;
      kinds.set(name, {
        rows: rows && Object.hasOwn(rows, name) ? rows[name]! : {},
        ...(tier !== undefined && { durability: tier }),
        bind: kinds.has(name) ? conflict(name) : () => binding,
      });
    }
  }
  for (let at: number = 0; at < OWNERS.length; ++at) {
    const group: Readonly<Record<string, IRegisteredKind>> = OWNERS[at] as Readonly<Record<string, IRegisteredKind>>;
    for (const name in group) {
      if (Object.hasOwn(group, name)) {
        for (let before: number = 0; before < at; ++before)
          if (Object.hasOwn(OWNERS[before]!, name))
            throw new Error(`Duplicate declaration kind: ${name}`);
        if (!kinds.has(name)) kinds.set(name, group[name]!);
      }
    }
  }
  return kinds;
}

/** The built-in owner of a name, if it has one. */
function builtinKind(name: string): IRegisteredKind | undefined {
  for (const group of OWNERS)
    if (Object.hasOwn(group, name))
      return (group as Readonly<Record<string, IRegisteredKind>>)[name];
  return undefined;
}

/** Report the same conflict as the model family when staging first needs its readers. */
function conflict(name: string): () => never {
  return () => { throw new Error(`Two model providers name ${JSON.stringify(name)}.`); };
}
