import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { IAddedLayer } from "../frame-adding/IAddedLayer";

/**
 * The stated movement with the additions on it.
 *
 * Only the joints are taken from the layer. A root may have got another way since it was laid,
 * and no addition on a coordinate changes a root.
 *
 * @param stated The movement for which `layAdded` gave the layer.
 */
export function overlayAdded(
  stated: readonly IAutoMovieResolvedPieces[],
  { pieces }: Pick<IAddedLayer, "pieces">,
): readonly IAutoMovieResolvedPieces[] {
  if (pieces.length === 0) return stated;
  return stated.map((one): IAutoMovieResolvedPieces => {
    const laid: IAutoMovieResolvedPieces | undefined = pieces.find(
      ({ body }) => body === one.body,
    );
    return laid === undefined ? one : { ...one, coordinates: laid.coordinates };
  });
}
