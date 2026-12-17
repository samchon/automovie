import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IWasherDrumSection } from "./IWasherDrumSection";
import type { IWasherDrumStation } from "./IWasherDrumStation";

/**
 * Extrude one rectangular surround from exactly shared cross-section vertices.
 *
 * The cells fill the rectangle `width` by `height` around the regular polygon
 * of `sides` sides and circumradius `radius` centred `centre` up, one edge
 * level at its bottom, between the `back` and `front` planes.
 *
 * @param builder The appliance enclosure to fill.
 * @param id The cells' id prefix; cell `k` is `${id}-${k}`.
 * @param section The cross section and its planes.
 */
export function washerDrumShell(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeAppliance.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >,
  id: string,
  section: IWasherDrumSection,
): void {
  const { centre, width, height, radius, sides, back, front, color }: IWasherDrumSection =
    section;
  const turn: number = 2 * Math.PI;
  const step: number = turn / sides;
  const apothem: number = radius * Math.cos(step / 2);
  const half: number = width / 2;
  const top: number = height - centre;

  // Include both polygons' corner rays so each pair lies on one edge of
  // each boundary. The resulting quadrilateral cells share their faces. A
  // rectangle corner on a polygon corner's ray, to the rounding of the two
  // angles, is that one ray: a second copy would bound a cell of no volume.
  const angles: number[] = [
    ...Array.from(
      { length: sides },
      (_: unknown, index: number): number => (index + 0.5) * step,
    ),
    ...[
      Math.atan2(top, half),
      Math.atan2(top, -half),
      turn + Math.atan2(-centre, -half),
      turn + Math.atan2(-centre, half),
    ].filter(
      (angle: number): boolean =>
        Math.abs(angle - (Math.round(angle / step - 0.5) + 0.5) * step) >
        8 * Number.EPSILON * angle,
    ),
  ].sort((a: number, b: number): number => a - b);
  const stations: IWasherDrumStation[] = angles.map((
    angle: number,
  ): IWasherDrumStation => {
    const x: number = Math.cos(angle);
    const y: number = Math.sin(angle);
    const inner: number =
      apothem / Math.cos(angle - Math.round(angle / step) * step);
    const outer: number = Math.min(
      half / Math.abs(x),
      y >= 0 ? top / y : -centre / y,
    );
    return {
      interior: AutoMovieCoreVector3.create(inner * x, centre + inner * y, 0),
      exterior: AutoMovieCoreVector3.create(outer * x, centre + outer * y, 0),
    };
  });
  stations.forEach((current: IWasherDrumStation, index: number): void => {
    const next: IWasherDrumStation = stations[(index + 1) % stations.length] ?? current;
    const perimeter: readonly IAutoMovieVector3[] = [
      current.interior,
      current.exterior,
      next.exterior,
      next.interior,
    ];
    const corners: IAutoMovieVector3[] = [back, front].flatMap(
      (z: number): IAutoMovieVector3[] =>
        perimeter.map(
          (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point, z }),
        ),
    );
    builder.convex(`${id}-${index + 1}`, corners, undefined, { color });
  });
}
