import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

/** Check bone identities and calipers before resolving original material planes. */
export function humanArmSections(
  input: unknown,
): asserts input is readonly IAutoMovieHumanNativeFields.IArmSection[] {
  if (!Array.isArray(input) || !input.length)
    throw new Error("Expected at least one arm section.");
  const seen = new Set<string>();
  for (const section of input) {
    if (!section || typeof section.bone !== "string" ||
        !/^(humerus|forearm|hand|(index|middle|ring|pinky)\.(proximal|middle|distal)|thumb\.(metacarpal|proximal|distal))$/.test(section.bone) ||
        !Number.isFinite(section.fraction) || section.fraction <= 0 || section.fraction >= 1 ||
        !Number.isFinite(section.depth) || section.depth <= 0 ||
        !Number.isFinite(section.breadth) || section.breadth <= 0 ||
        Object.keys(section).some((key) => !["bone", "fraction", "depth", "breadth"].includes(key)))
      throw new Error("Expected an arm bone, an interior fraction and positive calipers in millimetres.");
    const key = section.bone + "/" + section.fraction;
    if (seen.has(key)) throw new Error("Duplicate arm section at " + key);
    seen.add(key);
  }
}
