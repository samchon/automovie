import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import type { placeModel } from "./placeModel";

/**
 * List the parts that have matter and got no mass. A part that is only drawn and a line
 * are none. A part without volume stands under a stated total of the whole, unless it
 * states a mass of its own, which no volume could take. One with a volume may lack a mass
 * where the statement of its mass did not hold.
 */
export function unweighedParts(
  { physics, lines }: Pick<IModelInput, "physics" | "lines">,
  { placed }: Pick<ReturnType<typeof placeModel>, "placed">,
  pieces: readonly IModelPiece[], masses: Readonly<Record<string, number>>,
): IModelRecord["unweighed"] {
  const strings: Set<string> = new Set(lines.map((line) => line.id));
  const total: boolean = physics?.mass !== undefined ||
    physics?.massPer !== undefined;
  return pieces.filter((
    { element, part, form, member }: IModelPiece,
  ): boolean => {
    if (element.drawn || strings.has(element.id)) return false;
    if (member !== undefined) {
      const { nested } = placed.get(element.id)!;
      return nested!.unweighed.includes(member) || (!physics && Object.hasOwn(nested!.model.masses, member));
    }
    if (!physics) return true;
    if (form.volume) return !Object.hasOwn(masses, part.id);
    return !total || [element.mass, element.massPer, element.share, element.density].some((
      basis,
    ) => basis !== undefined);
  }).map(({ part }: IModelPiece): string => part.id);
}
