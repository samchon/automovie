/**
 * The height and the handle, metres, and the mass, kilograms, of a kettlebell whose
 * author states none.
 *
 * @reference Eleiko Competition Kettlebell, article 3085430,
 *   https://media.eleiko.com/admin/download-product-sheet.aspx?articlecode=3085430&language=en-us:
 *   16 kg, height 280 mm, handle 32 mm.
 */
export const KETTLEBELL_REFERENCE: Readonly<Record<"height" | "handleDiameter" | "mass", number>> = {
  height: 0.28,
  handleDiameter: 0.032,
  mass: 16,
};
