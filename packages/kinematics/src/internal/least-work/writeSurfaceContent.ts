import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContent } from "./IContent";
import type { IProblemImage } from "./IProblemImage";
import { mapDirection } from "./mapDirection";

/**
 * Write the surface of a site in the axes of its frame. `false` when it has no image, as a
 * solid whose own symmetry nobody states.
 */
export function writeSurfaceContent(
  content: IContent,
  { hand, side }: IProblemImage,
  { rig }: IAutoMovieResolvedRig,
  site: number,
): boolean {
  const { surface, on, rolls, habit }: IAutoMovieRigSite = rig.sites![site]!;
  const writeWay = (points: readonly IAutoMovieVector3[]) => (
    part: IContent,
  ): void => {
    for (const point of points) part.place(mapDirection(hand, side, point));
  };
  content.text(surface.type);
  if (rolls !== undefined) {
    const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(side, rolls);
    content.ratios(x, y, z);
  }
  content.sorted((habit ?? []).map((point) => writeWay([point])));
  switch (surface.type) {
    case "point":
      return true;
    case "line":
      content.lengths(surface.radius);
      content.least(
        surface.closed
          ? turnsOf(surface.points).map(writeWay)
          : [writeWay(surface.points)],
      );
      return true;
    case "patch":
      content.least(
        turnsOf(surface.outline.map(({ x, z }): IAutoMovieVector3 => ({ x, y: 0, z }))).map(
          writeWay,
        ),
      );
      return true;
    case "solid": {
      if (hand < 0) return false;
      const { id, material, ...solid }: IAutoMovieRigSolid = rig.links.find((
        link,
      ): boolean => link.id === on.id)!.solids.find(
        (one): boolean => one.id === surface.solid,
      )!;
      content.text(JSON.stringify(solid));
      return true;
    }
  }
}

/** The same closed way from each of its corners and in both senses. */
function turnsOf(
  points: readonly IAutoMovieVector3[],
): readonly (readonly IAutoMovieVector3[])[] {
  return [points, [...points].reverse()].flatMap((way) =>
    way.map((_, first: number): readonly IAutoMovieVector3[] => [
      ...way.slice(first),
      ...way.slice(0, first),
    ]),
  );
}
