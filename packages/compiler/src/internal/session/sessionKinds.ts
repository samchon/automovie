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

/** Bind the schema and staging capabilities to the same owner for the session. */
export function sessionKinds(
  generators: readonly IAutoMovieCompilerGenerator[],
): ReadonlyMap<string, IRegisteredKind> {
  const defaults = new Map<string, InstalledKind>();
  for (const group of OWNERS)
    for (const [name, kind] of Object.entries(group)) {
      if (defaults.has(name)) throw new Error(`Duplicate declaration kind: ${name}`);
      defaults.set(name, kind as IRegisteredKind);
    }
  if (!generators.length) return defaults;
  const kinds = new Map<string, IRegisteredKind>();
  for (const { products, rows, durability, staging } of generators) {
    for (const [name, offered] of Object.entries(products)) {
      const readers = staging && Object.hasOwn(staging, name) ? staging[name] : undefined;
      const { rig: read, drawn, requiresDrawn, coverField, wearerField } = readers ?? {};
      const rig = read?.bind(readers) ?? (offered?.includes("rig") ? readProductRig : undefined);
      const builtin = defaults.get(name);
      if (builtin) {
        // A model product alone may extend a built-in declaration. The
        // built-in owner still supplies the schema and its staging readers.
        kinds.set(name, kinds.has(name) || readers || rig
          ? { ...builtin, bind: conflict(name) }
          : builtin);
        continue;
      }
      const binding: IAutoMovieCompilerGenerator.IStaging = {
        ...(rig && { rig }),
        ...(drawn && { drawn: drawn.bind(readers) }),
        ...(requiresDrawn !== undefined && { requiresDrawn }),
        ...(coverField !== undefined && { coverField }),
        ...(wearerField !== undefined && { wearerField }),
      };
      const tier = durability && Object.hasOwn(durability, name) ? durability[name] : undefined;
      kinds.set(name, {
        rows: rows && Object.hasOwn(rows, name) ? structuredClone(rows[name]!) : {},
        ...(tier !== undefined && { durability: tier }),
        bind: kinds.has(name) ? conflict(name) : () => binding,
      });
    }
  }
  for (const [name, owner] of defaults)
    if (!kinds.has(name)) kinds.set(name, owner);
  return kinds;
}

/** Report the same conflict as the model family when staging first needs its readers. */
function conflict(name: string): () => never {
  return () => { throw new Error(`Two model providers name ${JSON.stringify(name)}.`); };
}
