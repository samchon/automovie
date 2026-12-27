import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * Paint the running gear and its fittings.
 *
 * The stock has the bicycle's matte finish (roughness 0.8) unless the part or
 * its material supplies the finish. A nested model supplies its own paint.
 *
 * @param look The color of each slot.
 */
export function paintSlots<D extends string>(
  parts: readonly IPart<D>[],
  look?: Readonly<Record<string, string>>,
): IPart<D>[] {
  return parts.map((part: IPart<D>): IPart<D> => {
    const color: string | undefined = part.color === undefined ? undefined : look?.[part.color];
    const matte: boolean = part.shape.type !== "assembly" && part.material === undefined &&
      part.roughness === undefined &&
      (typeof part.surface !== "object" || part.surface.appearance?.roughness === undefined);
    if (!matte && color === undefined) return part;
    return {
      ...part,
      ...(color === undefined ? {} : { color }),
      ...(matte ? { roughness: 0.8 } : {}),
    };
  });
}

type IPart<D extends string> = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>;
