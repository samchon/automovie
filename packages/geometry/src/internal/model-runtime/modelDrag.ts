import type {
  IAutoMovieBodyDrag,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

/** The air drag that a model states, with its reference area in square metres. */
export function modelDrag(
  drag: IAutoMovieModelPhysics["drag"],
): IAutoMovieBodyDrag | null {
  if (!drag) return null;
  const radius: number = typeof drag.area === "number"
    ? 0
    : drag.area.diameter / 2;
  return {
    coefficient: drag.coefficient,
    area: typeof drag.area === "number"
      ? drag.area
      : Math.PI * (radius * radius),
    ...(drag.out && { out: drag.out }),
  };
}
