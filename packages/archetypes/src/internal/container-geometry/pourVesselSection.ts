import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPourVesselSection } from "./IPourVesselSection";
import { POUR_VESSEL_SIDES } from "./POUR_VESSEL_SIDES";

/**
 * Generate a horizontal ceramic annulus with an optional projecting tip and two
 * spout shoulders at its front.
 */
export function pourVesselSection(
  radius: number,
  wall: number,
  y: number,
  spout: number,
): IPourVesselSection {
  const inner: IAutoMovieVector3[] = [];
  const outer: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < POUR_VESSEL_SIDES; ++i) {
    const angle: number = (2 * Math.PI * i) / POUR_VESSEL_SIDES;
    const x: number = Math.sin(angle);
    const z: number = Math.cos(angle);
    const extension: number =
      i === 0
        ? spout
        : i === 1 || i === POUR_VESSEL_SIDES - 1
          ? spout * 0.45
          : 0;
    const reach: number = radius + extension;
    inner.push(
      AutoMovieEngineVector3.create(x * (reach - wall), y, z * (reach - wall)),
    );
    outer.push(AutoMovieEngineVector3.create(x * reach, y, z * reach));
  }
  return { inner, outer };
}
