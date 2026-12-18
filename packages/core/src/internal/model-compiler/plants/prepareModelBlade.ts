import type {
  IAutoMovieMesh,
  IAutoMovieModelBlade,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { multiply } from "../../rotation/quaternion/multiply";
import { rotateVector } from "../../rotation/quaternion/rotateVector";

/** Where one blade stands and how it differs from the declared one. */
export interface IModelBladeStance {
  /** Its base, metres. */
  readonly position: IAutoMovieVector3;

  /** Turns `+Y` to its midrib at the base and `+Z` to its upper face. */
  readonly rotation: IAutoMovieQuaternion;

  /** Factor on its length and width. */
  readonly size: number;

  /** Its `bend`, degrees. */
  readonly bend: number;
}

/** The surface of a declared blade, ready to write at any stance. */
export interface IModelBlade {
  /** One-sided area of a blade of size 1, flat, square metres. */
  readonly area: number;

  /** Corners of one blade. */
  readonly vertices: number;

  /** Triangles of one blade. */
  readonly triangles: number;

  /** Append a blade to a mesh's arrays. */
  readonly write: (
    out: Pick<IAutoMovieMesh, "positions"> & {
      normals: number[];
      uvs: number[];
      indices: number[];
    },
    stance: IModelBladeStance,
  ) => void;
}

/**
 * Prepare the surface of a blade: a left edge, a midrib and a right edge, joined
 * row by row.
 *
 * The midrib bends at an even rate and so keeps its length, as the segments of
 * `GrassTuftFactory.create_asset` (`grassland/grass_tuft.py`) curl one after the
 * other. The edges rise by the square of their distance from it and the blade
 * turns evenly about it, as `decorate_leaf` and `decorate_monocot`
 * (`monocot/growth.py`) shape a leaf. All of Infinigen `3a33ea7191`
 * (`src/infinigen/assets/objects`), here in closed form, so the normals are the
 * surface's own.
 *
 * @throws {Error} If the blade has no length, area or rows, or its widths do not
 *   run from its base to its tip.
 */
export function prepareModelBlade(blade: IAutoMovieModelBlade): IModelBlade {
  const { length, widths, rows, cup = 0, twist = 0 } = blade;
  if (!(length > 0 && length < Infinity))
    throw new Error(`its blade's length of ${length} is no positive length`);
  if (!Number.isInteger(rows) || rows < 1)
    throw new Error(`its blade's ${rows} rows are no whole number above 0`);
  if (!Number.isFinite(cup) || !Number.isFinite(twist) || !Number.isFinite(blade.bend))
    throw new Error("its blade's bend, cup or twist is no number");
  const halves: number[] = Array.from({ length: rows + 1 }, (_: unknown, row: number): number =>
    halfWidth(widths, row / rows),
  );
  if (halves.slice(1, -1).some((half: number): boolean => half === 0))
    throw new Error("its blade has no width between its base and its tip");
  let area: number = 0;
  for (let row: number = 0; row < rows; ++row)
    area += ((halves[row]! + halves[row + 1]!) * length) / rows;
  if (!(area > 0)) throw new Error("its blade has no area");
  const turn: number = (twist * Math.PI) / 180;

  // A row without width is the midrib's corner alone.
  const sides: (readonly number[])[] = halves.map((half: number) => (half === 0 ? [0] : [-1, 0, 1]));
  const faces: number[] = [];
  let first: number = 0;
  for (let row: number = 0; row < rows; ++row) {
    const next: number = first + sides[row]!.length;
    const low = (side: number): number => first + (sides[row]!.length === 1 ? 0 : side);
    const high = (side: number): number => next + (sides[row + 1]!.length === 1 ? 0 : side);
    for (const side of [0, 1]) {
      if (low(0) !== low(1)) faces.push(low(side), low(side + 1), high(side + 1));
      if (high(0) !== high(1)) faces.push(low(side), high(side + 1), high(side));
    }
    first = next;
  }
  const vertices: number = first + sides[rows]!.length;
  const copies: number = blade.crossed === true ? 2 : 1;

  const once: IModelBlade["write"] = (out, { position, rotation, size, bend }): void => {
    const start: number = out.positions.length / 3;
    const whole: number = length * size;
    const bow: number = (bend * Math.PI) / 180;
    const curve: number = bow / whole;
    const spin: number = turn / whole;
    const place = (target: number[], local: IAutoMovieVector3, by: IAutoMovieVector3): void => {
      const { x, y, z }: IAutoMovieVector3 = rotateVector(rotation, local);
      target.push(x + by.x, y + by.y, z + by.z);
    };
    halves.forEach((half: number, row: number): void => {
      const at: number = row / rows;
      // The arc's chord leaves the base at half the angle turned so far.
      const bent: number = bow * at;
      const chord: number =
        whole * at * (bent === 0 ? 1 : Math.sin(bent / 2) / (bent / 2));
      const middle: readonly [number, number] = [
        chord * Math.cos(bent / 2),
        -chord * Math.sin(bent / 2),
      ];
      const along: readonly [number, number] = [Math.cos(bent), -Math.sin(bent)];
      const up: readonly [number, number] = [Math.sin(bent), Math.cos(bent)];
      const c: number = Math.cos(turn * at);
      const s: number = Math.sin(turn * at);
      for (const side of sides[row]!) {
        const x: number = side * half * size;
        const rise: number = (cup / size) * x * x;
        const slope: number = 2 * (cup / size) * x;
        // Across and upward directions, turned about the midrib.
        const acrossBy: number = x * s + rise * c;
        place(
          out.positions,
          {
            x: x * c - rise * s,
            y: middle[0] + acrossBy * up[0],
            z: middle[1] + acrossBy * up[1],
          },
          position,
        );
        // The cross product of the surface's two derivatives.
        const stretch: number = 1 + curve * acrossBy;
        const a: number = -slope * stretch;
        const t: number = -spin * (slope * rise + x);
        const size3: number = Math.hypot(a, t, stretch);
        const upward: number = a * s + stretch * c;
        place(
          out.normals,
          {
            x: (a * c - stretch * s) / size3,
            y: (t * along[0] + upward * up[0]) / size3,
            z: (t * along[1] + upward * up[1]) / size3,
          },
          ORIGIN,
        );
        out.uvs.push((side + 1) / 2, at);
      }
    });
    for (const corner of faces) out.indices.push(start + corner);
  };

  return {
    area,
    vertices: copies * vertices,
    triangles: (copies * faces.length) / 3,
    // The copy turns about the midrib before the stance, as ez-tree `dcf309bd86`
    // (`src/lib/tree.js`, `#meshLeaf`) turns its double billboard's second quad
    // by a quarter turn about the leaf's Y.
    write: (out, stance: IModelBladeStance): void => {
      once(out, stance);
      if (copies === 2)
        once(out, { ...stance, rotation: multiply(stance.rotation, QUARTER) });
    },
  };
}

/** Half the declared width at a share of the length. */
function halfWidth(widths: readonly IAutoMovieModelBlade.IWidth[], at: number): number {
  if (widths.length < 2 || widths[0]!.at !== 0 || widths.at(-1)!.at !== 1)
    throw new Error("its blade's widths do not run from 0 to 1");
  for (const [i, { at: here, width }] of widths.entries())
    if (!(width >= 0 && width < Infinity) || (i > 0 && !(here > widths[i - 1]!.at)))
      throw new Error("its blade's widths are out of order or no widths");
  const next: number = Math.max(1, widths.findIndex((width) => width.at >= at));
  const a: IAutoMovieModelBlade.IWidth = widths[next - 1]!;
  const b: IAutoMovieModelBlade.IWidth = widths[next]!;
  return (a.width + ((b.width - a.width) * (at - a.at)) / (b.at - a.at)) / 2;
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A quarter turn about the midrib. */
const QUARTER: IAutoMovieQuaternion = axisAngle({ x: 0, y: 1, z: 0 }, 90);
