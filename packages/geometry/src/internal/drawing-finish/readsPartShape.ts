import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

/** Whether a finish reads more of its part than the size, so that equal sizes may still differ. */
export function readsPartShape(
  { unit, bodies }: IAutoMovieModelDrawingFinish,
): boolean {
  return unit === "wall" || bodies.some(({ enabled, form }) => enabled !== 0 &&
    (form.type === "finish" ? readsPartShape(form)
    : form.unit === "wall" || form.type === "edge"
    || (form.type === "turned" && form.wall === true)
    || (form.type === "drawn" && form.bored === true)));
}
