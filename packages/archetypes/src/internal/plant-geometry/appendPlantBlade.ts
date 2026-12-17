import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlantBlade } from "./IPlantBlade";
import type { IPlantSheet } from "./IPlantSheet";

/**
 * Append one curved blade to a sheet, single sided on its upper face, so its
 * material draws both sides.
 *
 * The width, fold and twist are the ribbon of ProcThreeTree 68fe2ed (`blade`
 * in src/plants/surfaces.js, MIT): the half width follows a power of a sine
 * over the length with a narrow foot and tip, each edge rises by the fold, and
 * the twist grows with the square of the length. Its parabolic midrib, which
 * stretches as it arches, is replaced by a circular arc, so the bend keeps the
 * blade's length. Normals are averaged over the blade's own triangles by their
 * area, as the source's are.
 */
export function appendPlantBlade(sheet: IPlantSheet, blade: IPlantBlade): void {
  const { base, direction, normal, length, rows, columns }: IPlantBlade = blade;
  const side: IAutoMovieVector3 = AutoMovieCoreVector3.cross(direction, normal);
  const first: number = sheet.positions.length / 3;
  const across: number = columns + 1;
  for (let j: number = 0; j <= rows; ++j) {
    const t: number = j / rows;
    const turn: number = blade.bend * t;
    // The arc from the foot to t: its chord along the foot's tangent and its droop.
    const along: number = turn === 0 ? length * t : (length * Math.sin(turn)) / blade.bend;
    const droop: number = turn === 0 ? 0 : (length * (1 - Math.cos(turn))) / blade.bend;
    const half: number =
      blade.halfWidth *
      (FOOT + Math.max(0, Math.sin(Math.PI * t)) ** blade.shape * (1 + blade.flare * (t - 0.5)));
    const twist: number = blade.twist * t * t;
    for (let i: number = 0; i <= columns; ++i) {
      const x: number = (2 * i) / columns - 1;
      const reach: number = half * x * Math.cos(twist);
      const lift: number = half * (blade.fold * x * x + x * Math.sin(twist));
      // The upper face's normal at t is the foot's, turned with the midrib.
      const forward: number = along + lift * Math.sin(turn);
      const up: number = lift * Math.cos(turn) - droop;
      sheet.positions.push(
        base.x + direction.x * forward + normal.x * up + side.x * reach,
        base.y + direction.y * forward + normal.y * up + side.y * reach,
        base.z + direction.z * forward + normal.z * up + side.z * reach,
      );
      sheet.normals.push(0, 0, 0);
      sheet.uvs.push(i / columns, t);
      sheet.colors.push(...blade.tint);
      if (i === 0 || j === 0) continue;
      const corner: number = first + j * across + i;
      appendTriangle(sheet, corner - across - 1, corner - across, corner);
      appendTriangle(sheet, corner - across - 1, corner, corner - 1);
    }
  }
  for (let k: number = 3 * first; k < sheet.normals.length; k += 3) {
    const size: number = Math.hypot(
      sheet.normals[k]!,
      sheet.normals[k + 1]!,
      sheet.normals[k + 2]!,
    );
    sheet.normals[k]! /= size;
    sheet.normals[k + 1]! /= size;
    sheet.normals[k + 2]! /= size;
  }
}

/** Append one triangle and add its area normal to its corners. */
function appendTriangle({ positions: p, normals, indices }: IPlantSheet, a: number, b: number, c: number): void {
  indices.push(a, b, c);
  const ux: number = p[3 * b]! - p[3 * a]!;
  const uy: number = p[3 * b + 1]! - p[3 * a + 1]!;
  const uz: number = p[3 * b + 2]! - p[3 * a + 2]!;
  const vx: number = p[3 * c]! - p[3 * a]!;
  const vy: number = p[3 * c + 1]! - p[3 * a + 1]!;
  const vz: number = p[3 * c + 2]! - p[3 * a + 2]!;
  const x: number = uy * vz - uz * vy;
  const y: number = uz * vx - ux * vz;
  const z: number = ux * vy - uy * vx;
  for (const k of [3 * a, 3 * b, 3 * c]) {
    normals[k]! += x;
    normals[k + 1]! += y;
    normals[k + 2]! += z;
  }
}

/** Half width kept at the foot and the tip, as a share of the greatest, so no triangle closes. */
const FOOT: number = 0.022;
