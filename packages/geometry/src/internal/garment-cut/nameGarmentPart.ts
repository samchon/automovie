/**
 * Name the part of a dressing's model that draws a layer, or one form of a solid on it.
 *
 * @param solid Absent: the cloth.
 * @param form Which of the solid's forms, by its place in the cut.
 */
export function nameGarmentPart(
  layer: string,
  solid?: string,
  form: number = 0,
): string {
  const cloth: string = `layer.${layer}`;
  if (solid === undefined) return cloth;
  return form === 0 ? `${cloth}/${solid}` : `${cloth}/${solid}.${form}`;
}
