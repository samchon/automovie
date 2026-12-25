import { HUMAN_SURFACE_PARTS } from "./HUMAN_SURFACE_PARTS";
import type { IHumanSurfacePart } from "./IHumanSurfacePart";
import { humanNailOwner } from "./humanNailOwner";

/**
 * Name the owners of a finished skin as the rig and the appearance read them.
 *
 * A part with a reflection is the left one of its pair. The nail of a digit is
 * called after the digit with `Nail`. A cut leaves its own surface: the eye
 * pocket, the nasal passage, the slit between the lips and the cavity behind it.
 *
 * @param parts Part names of the surface. A reflected part ends in `.right`.
 * @returns The owner of each part. None repeats.
 */
export function humanSurfaceOwners(parts: readonly string[]): string[] {
  const all: ReadonlySet<string> = new Set(parts);
  return parts.map((name) => {
    const right: boolean = name.endsWith(".right");
    const base: string = right ? name.slice(0, -".right".length) : name;
    const nail: boolean = base.endsWith("Nail");
    const part: IHumanSurfacePart | undefined = HUMAN_SURFACE_PARTS[nail ? base.slice(0, -"Nail".length) : base];
    if (!part) throw new RangeError(`Unknown part of the skin: ${name}`);
    const paired: boolean = right || all.has(`${name}.right`);
    if (paired !== (part.owners.length === 2))
      throw new RangeError(`A part of the skin has the wrong number of sides: ${name}`);
    const owner: string = part.owners[right ? 1 : 0]!;
    return nail ? humanNailOwner(owner) : owner;
  });
}
