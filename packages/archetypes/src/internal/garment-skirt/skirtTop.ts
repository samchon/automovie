import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/**
 * One quarter of a skirt above its hip, by `FittedSkirtPanel` in
 * `assets/garment_programs/skirt_paneled.py` of maria-korosteleva/GarmentCode
 * `d449629979` (MIT, Maria Korosteleva), whose lines the steps name.
 */
export function skirtTop(
  { hipDrop, inclination }: Pick<Skirt.IDraft, "hipDrop" | "inclination">,
  { waist, hip, depth }: Skirt.IQuarter,
  face: "front" | "back",
): {
  /** Height of the waist over the front's. */
  readonly rise: number;

  /** What the side seam runs in from the hip to the waist. */
  readonly run: number;

  /** Cloth the dart takes up, zero where the side seam takes all. */
  readonly intake: number;

  /** Distance of the dart's apex from this waist. */
  readonly depth: number;
} {
  // 123, with the back's `hipline_ext` of 359.
  const extent: number = face === "front" ? 1 : 1.05;
  const rise: number = hipDrop * (extent - 1);
  // 118, 128-133 and 243-245, the hip's depth taken with the back's rise.
  const excess: number = hip - waist;
  const run: number = Math.min(
    Math.tan((inclination * Math.PI) / 180) * hipDrop * extent,
    excess,
  );
  // 124-125, the caller stating the depth under the front's waist.
  return { rise, run, intake: excess - run, depth: depth + rise };
}
