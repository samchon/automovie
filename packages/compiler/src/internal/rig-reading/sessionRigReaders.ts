import type { IRegisteredKind } from "../session/IRegisteredKind";
import type { IPartModelQueries } from "../session/part-model/IPartModelQueries";
import type { IDrawnReader } from "./IDrawnReader";
import type { IRigReader } from "./IRigReader";
import type { IWornRelations } from "./IWornRelations";
import { rigFinding } from "./rigFinding";

/** Install each owner's readers and relation fields together on first staging use. */
export function sessionRigReaders(
  kinds: ReadonlyMap<string, IRegisteredKind>,
  openParts: () => IPartModelQueries,
): IBindings {
  const readers: Record<string, IRigReader> = Object.create(null);
  const drawn: Record<string, IDrawnReader> = Object.create(null);
  const coverField: Record<string, string> = Object.create(null);
  const wearerField: Record<string, string> = Object.create(null);
  const requiresDrawn = new Set<string>();
  for (const [name, owner] of kinds) {
    const binding = owner.bind?.(openParts);
    if (!binding) continue;
    if (binding.rig) readers[name] = binding.rig;
    if (binding.drawn) drawn[name] = binding.drawn;
    if (binding.requiresDrawn) {
      if (!binding.drawn)
        drawn[name] = () => ({
          success: false,
          value: {},
          errors: [rigFinding({
            kind: "unsupported", segments: [], value: name,
            expected: "A reader for the required drawn offsets",
            reason: `The generator of ${name} requires offsets but supplies no reader.`,
            fix: "Register the drawn reader with the generator.",
          })],
        });
      requiresDrawn.add(name);
    }
    if (binding.coverField !== undefined) coverField[name] = binding.coverField;
    if (binding.wearerField !== undefined) wearerField[name] = binding.wearerField;
  }
  return { readers, drawn, requiresDrawn, relations: { coverField, wearerField } };
}

interface IBindings {
  readonly readers: Readonly<Record<string, IRigReader>>;
  readonly drawn: Readonly<Record<string, IDrawnReader>>;
  readonly requiresDrawn: ReadonlySet<string>;
  readonly relations: IWornRelations;
}
