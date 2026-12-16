import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion as Q,
  AutoMovieCoreVector3 as V,
} from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentTopology,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import type { IShirtSection } from "./IShirtSection";
import { shirtError } from "./shirtError";

/** Place the torso once. Its armhole particles also own the sleeve caps. */
export function prepareShirtPose(
  p: Shirt.IParams,
  draft: Shirt.IDraft,
  mesh: IAutoMovieGarmentTopology,
): Shirt.IPrepared["pose"] {
  const fixed: Float64Array = new Float64Array(3 * mesh.masses.length);
  const placed: Set<number> = new Set();
  const depth: number = (p.left.chest + (p.right ?? p.left).chest) / Math.PI;
  const top: number = p.hemHeight + p.torso;
  const readers = (["left", "right"] as const).map((side) => {
    const sign: number = side === "left" ? 1 : -1;
    const s: Shirt.ISide = p[side] ?? p.left;
    const radius: number = (s.arm + s.ease) / (2 * Math.PI);
    const origin: IAutoMovieVector3 = { x: sign * s.shoulder, y: top - radius, z: 0 };
    const axis: IAutoMovieVector3 = { x: sign, y: 0, z: 0 };
    const sections: IShirtSection[] = [];
    const base: number = draft.pattern.panels.find((panel) => panel.id === side + ".front.sleeve")!
      .edges.find((edge) => edge.id === "cap")!.points.reduce(
        (min: number, point: IAutoMovieVector2): number => Math.min(min, point.y), Infinity,
      );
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
        const face: number = name.includes(".back") ? -1 : 1;
        const x: number = Math.abs(point.x);
        if (!moving) {
          // A quarter ellipse below the pit flattens into the shoulder seam.
          // The armhole bulges front and back between its two shared ends.
          const u: number = Math.min(1, (p.torso - point.y) / p.depth);
          const angle: number = Math.PI * x / (2 * s.chest);
          const outer: number = Math.min(1, x / s.shoulder);
          fixed[offset] = sign * (x * (1 - u) + u * (2 * s.chest / Math.PI) * Math.sin(angle));
          fixed[offset + 1] = p.hemHeight + point.y;
          fixed[offset + 2] = face * (u * depth * Math.cos(angle) + radius * outer * Math.sin(Math.PI * u));
          continue;
        }
        // Unroll one half circumference from the outer seam to the inner.
        const t: number = Math.max(0, Math.min(1, (point.y - p.band) / (base - p.band)));
        const width: number = (1 - t) * s.cuff / 2 + t * Math.PI * radius;
        const angle: number = Math.PI * x / width;
        sections.push({
          offset,
          travel: s.length - point.y,
          radial: { x: 0, y: width / Math.PI * Math.cos(angle), z: face * width / Math.PI * Math.sin(angle) },
        });
      }

    return (arm: Shirt.IArm, positions: Float64Array): IAutoMovieArchetypeError | null => {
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
      const error: IAutoMovieArchetypeError | null = readers[i]!(arms[side], value);
      if (error) errors.push(error);
    }
    if (!errors.length && !value.every(Number.isFinite))
      errors.push(shirtError("positions", arms, "finite world coordinates"));
    return errors.length ? { success: false, errors, value: null } : { success: true, value };
  };
}
