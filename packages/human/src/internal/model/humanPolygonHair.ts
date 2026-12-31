import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPolygonLook,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { facetHumanPolygon } from "./facetHumanPolygon";

/**
 * Draw a faceted cap over the upper quarter of the head, and a ball behind it where the
 * hair has a bun. Every length is a share of the extents of the head.
 *
 * @param head The drawn corners of the head in the frame of its link, `[x, y, z, ...]`.
 */
export function humanPolygonHair(
  head: IAutoMovieMesh["positions"],
  { style, bun = BUNS[style] }: IAutoMovieHumanPolygonLook.IHair,
): readonly { readonly id: string; readonly mesh: IAutoMovieMesh }[] {
  const points: readonly number[] = Array.from(head);
  const [across, tall, deep] = [0, 1, 2].map((axis) => {
    const values: readonly number[] = points.filter((_, i) => i % 3 === axis);
    const least: number = Math.min(...values);
    const most: number = Math.max(...values);
    return { size: most - least, centre: (least + most) / 2 };
  }) as [IExtent, IExtent, IExtent];
  const cap: IAutoMovieMesh = ball(
    { x: across.size * CAP.radii.x, y: tall.size * CAP.radii.y, z: deep.size * CAP.radii.z },
    {
      x: across.centre,
      y: tall.centre + tall.size * CAP.rise,
      z: deep.centre - deep.size * CAP.back,
    },
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(CAP.tilt),
  );
  if (bun === null) return [{ id: "hair", mesh: cap }];
  const radius: number = across.size * bun.radius;
  return [{ id: "hair", mesh: cap }, { id: "hair.bun", mesh: ball(
    { x: radius, y: radius, z: radius },
    {
      x: across.centre,
      y: tall.centre + tall.size * bun.rise,
      z: deep.centre - deep.size * bun.back,
    },
    AutoMovieGeometryQuaternion.identity(),
  ) }];
}

interface IExtent {
  readonly size: number;
  readonly centre: number;
}

/** A globe of twelve sides and eight bands, stretched, then turned and placed. */
function ball(
  radii: IAutoMovieVector3,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let band: number = 0; band <= BANDS; ++band)
    for (let side: number = 0; side < SIDES; ++side) {
      const down: number = (band / BANDS) * Math.PI;
      const around: number = (side / SIDES) * 2 * Math.PI;
      const wide: number = band === 0 || band === BANDS ? 0 : AutoMovieGeometryMath.sin(down);
      positions.push(-wide * AutoMovieGeometryMath.cos(around), AutoMovieGeometryMath.cos(down), wide * AutoMovieGeometryMath.sin(around));
    }
  for (let band: number = 0; band < BANDS; ++band)
    for (let side: number = 0; side < SIDES; ++side) {
      const next: number = (side + 1) % SIDES;
      const [a, b, c, d] = [
        band * SIDES + next, band * SIDES + side,
        (band + 1) * SIDES + side, (band + 1) * SIDES + next,
      ];
      // At a pole both corners of a side are one point.
      if (band > 0) indices.push(a, b, d);
      if (band + 1 < BANDS) indices.push(b, c, d);
    }
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint({
    position, rotation,
  });
  return facetHumanPolygon(positions, indices, ({ x, y, z }) =>
    place({ x: x * radii.x, y: y * radii.y, z: z * radii.z }));
}

const SIDES: number = 12;
const BANDS: number = 8;

/**
 * Own: the cap in shares of the head, a convention of the drawing that was measured on
 * nobody. The tilt in degrees sweeps its front edge up and leaves room for raised brows.
 */
const CAP = {
  radii: { x: 0.47, y: 0.19, z: 0.48 },
  rise: 0.4,
  back: 0.14,
  tilt: -30,
} as const;

/** Own: the bun of each style, a convention of the drawing that was measured on nobody. */
const BUNS: Readonly<
  Record<
    IAutoMovieHumanPolygonLook.IHair["style"],
    IAutoMovieHumanPolygonLook.IBun | null
  >
> = {
  crop: null,
  bun: { radius: 0.23, rise: 0.37, back: 0.5 },
};
