import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion as Q,
  AutoMovieCoreVector3 as V,
} from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentTopology,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import type { IShirtDraft } from "./IShirtDraft";
import type { IShirtSection } from "./IShirtSection";
import type { IShirtSide } from "./IShirtSide";
import { shirtError } from "./shirtError";

/** Place the torso once. Its armhole particles also own the sleeve caps. */
export function prepareShirtPose(
  p: Shirt.IParams,
  draft: IShirtDraft,
  mesh: IAutoMovieGarmentTopology,
): Shirt.IPrepared["pose"] {
  const fixed: Float64Array = new Float64Array(3 * mesh.masses.length);
  const placed: Set<number> = new Set();
  const top: number = p.hemHeight + p.torso;
  // Each face's width from its centre line along the side seam, which
  // runs straight between consecutive levels from the hem to the armhole base.
  const pit: number = p.torso - p.depth;
  const outlines: IShirtSide.ILevel[][] = draft.sides.map(
    (m: IShirtSide): IShirtSide.ILevel[] => [
      { height: 0, ...m.hem },
      ...m.levels,
      { height: pit, ...m.chest },
    ],
  );
  function width(side: 0 | 1, face: "front" | "back", y: number): number {
    const outline: IShirtSide.ILevel[] = outlines[side]!;
    const k: number = outline.findIndex(
      (_, i: number): boolean => i === outline.length - 2 || y <= outline[i + 1]!.height,
    );
    const [a, b] = [outline[k]!, outline[k + 1]!];
    return a[face] +
      (b[face] -
      a[face]) * Math.min(1, Math.max(0, (y - a.height) / (b.height - a.height)));
  }
  const readers = (["left", "right"] as const).map((side, index: number) => {
    const sign: number = side === "left" ? 1 : -1;
    const s: Shirt.ISide = p[side] ?? p.left;
    const m: IShirtSide = draft.sides[index]!;
    const radius: number = (s.arm + s.ease) / (2 * Math.PI);
    const origin: IAutoMovieVector3 = { x: sign * s.shoulder, y: top - radius, z: 0 };
    const axis: IAutoMovieVector3 = { x: sign, y: 0, z: 0 };
    const sections: IShirtSection[] = [];
    const base: number = s.length - m.rise;
    // Process both torso faces before any sleeve. A sewn point occurs in
    // several charts but has just one position, even at a four-way junction.
    for (const moving of [false, true])
      for (const [i, point] of mesh.flat.entries()) {
        const name: string = mesh.panels[i]!;
        const particle: number = mesh.particles[i]!;
        if (placed.has(particle) || !name.startsWith(side + ".") ||
            moving !== (name.endsWith(".sleeve") || name.endsWith(".cuff"))) continue;
        placed.add(particle);
        const offset: number = 3 * particle;
        const back: boolean = name.includes(".back");
        const face: number = back ? -1 : 1;
        const key = back ? "back" : "front";
        const x: number = Math.abs(point.x);
        if (!moving) {
          // A quarter ellipse below the pit flattens into the shoulder seam.
          // Its lateral semi-axis belongs to this side and its sagittal
          // semi-axis to this face, so the side and centre back seams,
          // shared between charts, land on one point.
          // The armhole bulges front and back between its two shared ends.
          const u: number = Math.min(1, (p.torso - point.y) / p.depth);
          const own: number = width(index as 0 | 1, key, point.y);
          const angle: number = Math.PI * x / (2 * own);
          const outer: number = Math.min(1, x / s.shoulder);
          const lateral: number = (own + width(index as 0 | 1, back ? "front" : "back", point.y)) / Math.PI;
          const sagittal: number = (width(0, key, point.y) + width(1, key, point.y)) / Math.PI;
          fixed[offset] = sign * (x * (1 - u) + u * lateral * Math.sin(angle));
          fixed[offset + 1] = p.hemHeight + point.y;
          fixed[offset + 2] = face * (u * sagittal * Math.cos(angle) + radius * outer * Math.sin(Math.PI * u));
          continue;
        }
        // Wrap both halves around one circle by arc length from the outer
        // seam, so each meets the other at the inner seam.
        const t: number = Math.max(0, Math.min(1, (point.y - p.band) / (base - p.band)));
        const r: number = ((1 - t) * (m.cuff.front + m.cuff.back) + t * (m.sleeve.front + m.sleeve.back)) / (2 * Math.PI);
        const angle: number = x / r;
        sections.push({
          offset,
          travel: s.length - point.y,
          radial: { x: 0, y: r * Math.cos(angle), z: face * r * Math.sin(angle) },
        });
      }

    return (
      arm: Shirt.IArm,
      positions: Float64Array,
    ): IAutoMovieArchetypeError | null => {
      for (const key of ["upper", "lower"] as const) {
        const length: number = V.length(arm[key]);
        if (!(Number.isFinite(length) && length > 0))
          return shirtError(`${side}.${key}`, arm[key], "a finite nonzero direction");
      }
      if (!(Number.isFinite(arm.elbow) && arm.elbow > 0))
        return shirtError(`${side}.elbow`, arm.elbow, "a positive finite upper arm length");
      const upper: IAutoMovieVector3 = V.normalize(arm.upper);
      const lower: IAutoMovieVector3 = V.normalize(arm.lower);
      const joint: IAutoMovieVector3 = V.addScaled(origin, upper, arm.elbow);
      const turn: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(axis, upper);
      const bend: IAutoMovieQuaternion = Q.multiply(AutoMovieCoreMath.rotationBetween(upper, lower), turn);
      for (const { offset, travel, radial } of sections) {
        const forearm: boolean = travel > arm.elbow;
        const centre: IAutoMovieVector3 = forearm
          ? V.addScaled(joint, lower, travel - arm.elbow)
          : V.addScaled(origin, upper, travel);
        const point: IAutoMovieVector3 = V.add(centre, Q.rotateVector(forearm ? bend : turn, radial));
        positions[offset] = point.x;
        positions[offset + 1] = point.y;
        positions[offset + 2] = point.z;
      }
      return null;
    };
  });
  return (arms: Shirt.IPose) => {
    const value: Float64Array = fixed.slice();
    const errors: IAutoMovieArchetypeError[] = [];
    for (const [i, side] of (["left", "right"] as const).entries()) {
      const error: IAutoMovieArchetypeError | null = readers[i]!(
        arms[side],
        value,
      );
      if (error) errors.push(error);
    }
    if (!errors.length && !value.every(Number.isFinite))
      errors.push(shirtError("positions", arms, "finite world coordinates"));
    return errors.length
      ? { success: false, errors, value: null }
      : { success: true, value };
  };
}
