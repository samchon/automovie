import { formatPointer } from "../animation-channels/formatPointer";

/**
 * Name the part of a dressing's model that draws a layer, or one form of a solid on it.
 *
 * The first slash of a name ends the layer. A slash within the id of the layer is escaped as in a
 * JSON pointer, so a layer `a/b` never gets the name of the solid `b` of a layer `a`.
 *
 * @param solid Absent: the cloth.
 * @param form Which of the solid's forms, by its place in the cut.
 */
export function nameGarmentPart(
  layer: string,
  solid?: string,
  form: number = 0,
): string {
  const cloth: string = `layer.${formatPointer([layer]).slice(1)}`;
  if (solid === undefined) return cloth;
  return form === 0 ? `${cloth}/${solid}` : `${cloth}/${solid}.${form}`;
}
