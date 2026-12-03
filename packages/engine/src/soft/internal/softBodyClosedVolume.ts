import type { IAutoMovieSoftPressure } from "@automovie/interface";

interface IClosedSurface {
  particles: number;
  columns: number;
  rows: number;
  faces: readonly (readonly [number, number, number])[];
}

export namespace softBodyClosedVolume {
  /**
   * Prepare oriented triangle offsets for a wrapped lattice. Each tube end
   * closes with a fan about its row mean. A sphere uses those means as poles.
   */
  export function prepareSoftBodyClosedSurface(
    columns: number,
    rows: number,
    closure: IAutoMovieSoftPressure["closure"],
  ): IClosedSurface {
    const particles: number = columns * rows;
    const faces: [number, number, number][] = [];
    function vertex(row: number, column: number): number {
      if (closure === "sphere") {
        if (row === 0) return 3 * particles;
        if (row === rows - 1) return 3 * (particles + 1);
      }
      return 3 * (row * columns + column);
    }

    for (let column: number = 0; column < columns; ++column) {
      const next: number = (column + 1) % columns;
      for (let row: number = 0; row + 1 < rows; ++row) {
        const a: number = vertex(row, column);
        const b: number = vertex(row, next);
        const c: number = vertex(row + 1, next);
        const d: number = vertex(row + 1, column);
        if (a !== b) faces.push([a, b, c]);
        if (c !== d) faces.push([a, c, d]);
      }
      if (closure === "tube") {
        faces.push([3 * particles, vertex(0, next), vertex(0, column)]);
        faces.push([
          3 * (particles + 1),
          vertex(rows - 1, column),
          vertex(rows - 1, next),
        ]);
      }
    }
    return { particles, columns, rows, faces };
  }

  /**
   * Read six times the signed volume from the oriented surface. Optionally sum
   * twice each triangle's area normal at its corners for pressure impulses.
   *
   * Jolt Physics 7f019b7 (MIT), SoftBodyMotionProperties::GetVolumeTimesSix.
   */
  export function softBodyClosedVolumeTimesSix(
    surface: IClosedSurface,
    position: ArrayLike<number>,
    coordinates: Float64Array<ArrayBufferLike>,
    normals?: Float64Array<ArrayBufferLike>,
  ): number {
    const { particles, columns, rows, faces }: IClosedSurface = surface;
    const end: number = 3 * particles;
    for (let i: number = 0; i < end; ++i)
      coordinates[i] = position[i]! - position[i % 3]!;

    coordinates.fill(0, end);
    for (let axis: number = 0; axis < 3; ++axis)
      for (let column: number = 0; column < columns; ++column) {
        coordinates[end + axis] += coordinates[3 * column + axis]! / columns;
        coordinates[end + 3 + axis] +=
          coordinates[3 * ((rows - 1) * columns + column) + axis]! / columns;
      }

    normals?.fill(0);
    let six: number = 0;
    for (const [a, b, c] of faces) {
      const ax: number = coordinates[a]!;
      const ay: number = coordinates[a + 1]!;
      const az: number = coordinates[a + 2]!;
      const ux: number = coordinates[b]! - ax;
      const uy: number = coordinates[b + 1]! - ay;
      const uz: number = coordinates[b + 2]! - az;
      const vx: number = coordinates[c]! - ax;
      const vy: number = coordinates[c + 1]! - ay;
      const vz: number = coordinates[c + 2]! - az;
      const nx: number = uy * vz - uz * vy;
      const ny: number = uz * vx - ux * vz;
      const nz: number = ux * vy - uy * vx;
      six += ax * nx + ay * ny + az * nz;
      if (normals !== undefined) {
        normals[a] += nx;
        normals[a + 1] += ny;
        normals[a + 2] += nz;
        normals[b] += nx;
        normals[b + 1] += ny;
        normals[b + 2] += nz;
        normals[c] += nx;
        normals[c + 1] += ny;
        normals[c + 2] += nz;
      }
    }
    return six;
  }

  /** Prepare the signed volume reader for the same closed surface as pressure. */
  export function prepareSoftBodyClosedVolume(
    columns: number,
    rows: number,
    closure: IAutoMovieSoftPressure["closure"],
  ): (position: ArrayLike<number>) => number {
    const surface: IClosedSurface = softBodyClosedVolume.prepareSoftBodyClosedSurface(
      columns,
      rows,
      closure,
    );
    return (position: ArrayLike<number>): number =>
      softBodyClosedVolume.softBodyClosedVolumeTimesSix(
        surface,
        position,
        new Float64Array(3 * (surface.particles + 2)),
      ) / 6;
  }
}
