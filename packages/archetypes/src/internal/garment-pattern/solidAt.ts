import type {
  IAutoMovieGarmentSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Fix a solid to a site and call it like the site.
 *
 * @param shift Metres along the site's axes besides the solid's own offset.
 */
export function solidAt(
  site: string,
  { offset, ...body }: IAutoMovieGarmentSolid.IBody,
  shift: Readonly<Partial<IAutoMovieVector3>> = {},
): IAutoMovieGarmentSolid {
  const sum = (axis: "x" | "y" | "z"): number => (offset?.[axis] ??
    0) +
    (shift[axis] ??
    0);
  return {
    id: site,
    site,
    ...body,
    offset: { x: sum("x"), y: sum("y"), z: sum("z") },
  };
}
