import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Reflect loose matter with the part that states it.
 *
 * Triangles and tetrahedra take their corners in the other order, so that a closed sheet
 * keeps its inside, a volume its sign and a fold its side.
 *
 * @param root Root link of the part, in whose frame the points rest.
 * @param image Reflects a point or a direction in the frame of a link.
 */
export function mirrorLoose(
  row: IAutoMovieRigLoose,
  root: string,
  image: (link: string, vector: IAutoMovieVector3) => IAutoMovieVector3,
): IAutoMovieRigLoose {
  if (row.type === "joints") return row;
  const own: Pick<IAutoMovieRigLooseMatter, "rest" | "begin" | "fixed"> = {
    rest: each(row.rest, root),
    ...(row.begin && { begin: each(row.begin, root) }),
    fixed: row.fixed.map((fixed) => ({
      ...fixed,
      ...(fixed.at && { at: each(fixed.at, fixed.link) }),
    })),
  };
  switch (row.type) {
    case "cord":
      return {
        ...row,
        ...own,
        ...(row.guides && {
          guides: row.guides.map((guide) => ({
            ...guide,
            center: image(guide.link, guide.center),
            axis: guide.axis && image(guide.link, guide.axis),
            side: guide.side && image(guide.link, guide.side),
          })),
        }),
        ...(row.flat && { flat: { ...row.flat, out: each(row.flat.out, root) } }),
      };
    case "sheet":
      return {
        ...row,
        ...own,
        triangles: swapped(row.triangles, 3, 1),
        // The flat corners follow their triangle, so a thread in their axes stays as it is.
        ...(row.flat && { flat: swapped(row.flat, 6, 2) }),
        ...(row.thread && row.flat === undefined && { thread: each(row.thread, root) }),
      };
    case "volume":
      return { ...row, ...own, tetrahedra: swapped(row.tetrahedra, 4, 1) };
  }

  function each(values: Float64Array, link: string): Float64Array {
    const result: Float64Array = new Float64Array(values.length);
    for (let i: number = 0; i < values.length; i += 3) {
      const { x, y, z }: IAutoMovieVector3 = image(link, {
        x: values[i]!, y: values[i + 1]!, z: values[i + 2]!,
      });
      result.set([x, y, z], i);
    }
    return result;
  }
}

/** Exchange the last two corners of each cell. */
function swapped<Numbers extends Uint32Array | Float64Array>(
  values: Numbers,
  cell: number,
  corner: number,
): Numbers {
  const result: Uint32Array | Float64Array = values.slice();
  for (let end: number = cell; end <= values.length; end += cell)
    for (let i: number = end - corner; i < end; ++i) {
      result[i] = values[i - corner]!;
      result[i - corner] = values[i]!;
    }
  return result as Numbers;
}
