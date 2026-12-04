import type { IAutoMovieSoftPressure } from "@automovie/interface";

import { prepareSoftBodyClosedSurface } from "../../internal/soft-body-volume/prepareSoftBodyClosedSurface";
import { softBodyClosedVolumeTimesSix } from "../../internal/soft-body-volume/softBodyClosedVolumeTimesSix";

/**
 * Prepare the closed surface and step factor for pressure impulses.
 *
 * Jolt Physics 7f019b7 (MIT), SoftBodyMotionProperties::ApplyPressure,
 * distributes the oriented triangle force equally among its three corners.
 * Each virtual cap centre or pole transfers its share to its source row.
 */
export function prepareSoftBodyPressure(
  columns: number,
  rows: number,
  { amount, ambient, closure }: IAutoMovieSoftPressure,
  dt: number,
): () => (
  position: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  velocity: Float64Array<ArrayBufferLike>,
) => void {
  const surface: ReturnType<typeof prepareSoftBodyClosedSurface> =
    prepareSoftBodyClosedSurface(columns, rows, closure);
  const ambientSixth: number = ambient / 6;
  const coordinateCount: number = 3 * surface.particles;
  const inverseColumns: number = 1 / columns;
  return () => {
    const coordinates: Float64Array<ArrayBuffer> = new Float64Array(
      coordinateCount + 6,
    );
    const normals: Float64Array<ArrayBuffer> = new Float64Array(
      coordinateCount + 6,
    );
    return (
      position: Float64Array<ArrayBufferLike>,
      inverseMass: Float64Array<ArrayBufferLike>,
      velocity: Float64Array<ArrayBufferLike>,
    ): void => {
      const sixVolume: number = softBodyClosedVolumeTimesSix(
        surface,
        position,
        coordinates,
        normals,
      );
      if (sixVolume <= 0) return;
      const coefficient: number = (amount / sixVolume - ambientSixth) * dt;
      for (let cap: number = 0; cap < 2; ++cap) {
        const row: number = 3 * cap * (surface.particles - columns);
        const center: number = coordinateCount + 3 * cap;
        for (let i: number = 0; i < 3 * columns; ++i)
          normals[row + i] += normals[center + i % 3]! * inverseColumns;
      }
      for (let particle: number = 0; particle < surface.particles; ++particle) {
        if (inverseMass[particle] === 0) continue;
        const scale: number = coefficient * inverseMass[particle]!;
        const base: number = 3 * particle;
        velocity[base] += scale * normals[base]!;
        velocity[base + 1] += scale * normals[base + 1]!;
        velocity[base + 2] += scale * normals[base + 2]!;
      }
    };
  };
}
