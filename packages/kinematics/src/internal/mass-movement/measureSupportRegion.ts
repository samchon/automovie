import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";

/**
 * Outline what contacts on any planes bear under round friction cones.
 *
 * The region of `physics` is told in accelerations against the standard gravity. A body
 * whose weight is the upward part of the force and that accelerates level only asks for
 * exactly this force.
 *
 * @param tolerance How far a curved rim may pass a side, metres.
 */
export function measureSupportRegion(
  { contacts, force, twist, height }: IBearingQuestion,
  tolerance: number,
): ILoadRegion {
  const owners: number[] = contacts.flatMap(({ corners }, index) =>
    corners.map(() => index),
  );
  const mass: number = force.y / Gravity.STANDARD;
  const region = Balance.prepareSupportRegion({
    contacts: contacts.flatMap(({ corners, normal, friction, pull }) => corners.map((
      point,
    ) => ({
      point,
      normal: normal ?? { x: 0, y: 1, z: 0 },
      friction: normal && friction !== null ? friction : Infinity,
      pull: normal ? (pull ?? 0) : Infinity,
    }))),
    mass, tolerance,
  })({ x: force.x / mass, y: 0, z: force.z / mass }, twist);
  if (!region.success) return { bears: false, sides: [], corners: [] };
  const least: number = LOADED * V.length(force);
  return {
    bears: true,
    sides: region.edges.map(({ normal, offset }) => ({
      x: normal.x,
      z: normal.z,
      most: offset - normal.y * height,
    })),
    corners: region.corners.map(({ point, forces }) => {
      const rise: number = (height - point.y) / force.y;
      const loads: readonly Vector[] = forces();
      return {
        x: point.x + rise * force.x,
        z: point.z + rise * force.z,
        bearers: contacts.flatMap((_, index) =>
          loads.some(
            (load, corner) => owners[corner] === index && V.length(load) > least,
          )
            ? [index]
            : [],
        ),
      };
    }),
  };
}

/** Share of the whole force below which a contact counts as unloaded, as the search rounds. */
const LOADED: number = 1e-9;
