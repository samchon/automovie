import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedRecord } from "../quadruped-placement/QuadrupedRecord";

/**
 * A quadruped's barrel, the trunk's and the hindquarters' solid. Its cross
 * section is an ellipse whose perimeter is the heart girth. The capsule runs
 * along the bar's axis and ends in half-ellipsoids, so it is the round capsule
 * of unit radius with its lateral axis scaled by the half-width and the other
 * two by the half-depth.
 *
 * In a part's own frame the axis is +Y, the lateral axis X and the dorsoventral
 * axis Z. These are the frame and centre that `AutoMovieArchetypeBuilder.rod`
 * gives a bar. The drawn and physical solid is the convex hull of rings sampled
 * on that surface. Each ring holds the exact lateral and dorsoventral extremes,
 * so the dorsal line, the belly and both flanks lie on the true oval.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
export namespace QuadrupedBarrel {
  /** The barrel's elliptic cross section, metres. */
  export interface ISection {
    /** The lateral semi-axis, from the median plane to either flank. */
    halfWidth: number;

    /** The dorsoventral semi-axis, from the axis to the back or the belly. */
    halfDepth: number;
  }

  /**
   * The section of a measured girth and width-to-depth ratio.
   *
   * Ramanujan's second approximation of an ellipse's perimeter is homogeneous
   * in the two semi-axes. A ratio therefore fixes the perimeter of the ellipse
   * with unit half-depth, and the girth divided by it is the half-depth. At the
   * equine ratio the approximation differs from the Gauss-Kummer series by
   * 3e-12 of the girth, far inside any measured girth.
   *
   * @param girth The heart girth, the section's perimeter, metres.
   * @param ratio Body width over body depth at the girth; 1 gives a circle.
   * @returns The section.
   */
  export function of(girth: number, ratio: number): ISection {
    const h: number = ((ratio - 1) / (ratio + 1)) ** 2;
    const unit: number =
      Math.PI * (ratio + 1) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    const halfDepth: number = girth / unit;
    return { halfWidth: ratio * halfDepth, halfDepth };
  }

  /**
   * The half-width at a height above or below the axis, where a flap, a leather
   * or a shaft passes the flank.
   *
   * @param section The section.
   * @param rise The height from the axis, metres; either sign.
   * @returns The half-width there, zero beyond the back or the belly.
   */
  export function across(section: ISection, rise: number): number {
    const share: number = rise / section.halfDepth;
    return share * share >= 1
      ? 0
      : section.halfWidth * Math.sqrt(1 - share * share);
  }

  /**
   * The half-depth at a lateral offset, where a limb's sagittal plane cuts the
   * barrel.
   *
   * @param section The section.
   * @param lateral The offset from the median plane, metres; either sign.
   * @returns The half-depth there, zero beyond either flank.
   */
  export function chord(section: ISection, lateral: number): number {
    const share: number = lateral / section.halfWidth;
    return share * share >= 1
      ? 0
      : section.halfDepth * Math.sqrt(1 - share * share);
  }

  /**
   * A point a strap's centre passes round an elliptic section, a length outside
   * its surface along the outward normal.
   *
   * @param section The section: the lateral semi-axis, and the other one in its
   *   plane.
   * @param angle The ellipse's parametric angle, radians from the `+X` flank
   *   toward the second semi-axis.
   * @param by The offset outside the surface, metres.
   * @returns The point's lateral and second coordinates about the centre.
   */
  export function wrap(section: ISection, angle: number, by: number): IWrap {
    const c: number = Math.cos(angle);
    const s: number = Math.sin(angle);
    const nx: number = section.halfDepth * c;
    const ny: number = section.halfWidth * s;
    const length: number = Math.hypot(nx, ny);
    return {
      across: section.halfWidth * c + (by * nx) / length,
      along: section.halfDepth * s + (by * ny) / length,
    };
  }

  /**
   * Where two tangents of the section's parallel curve meet: the corner of a
   * straight-strapped polygon whose sides touch that curve, so each side keeps
   * its offset outside the surface.
   *
   * A tangent line of the parallel curve at parametric angle `t` is the
   * ellipse's own, moved out by the offset: `b cos t · x + a sin t · y = a b +
   * by · N(t)`, with `N(t) = √(b² cos² t + a² sin² t)` (the support function of
   * an ellipse).
   *
   * @param section The section, as for `wrap`.
   * @param from The first tangent's parametric angle, radians.
   * @param to The second tangent's parametric angle, radians.
   * @param by The offset outside the surface, metres.
   * @returns The corner's lateral and second coordinates about the centre.
   */
  export function corner(
    section: ISection,
    from: number,
    to: number,
    by: number,
  ): IWrap {
    const a: number = section.halfWidth;
    const b: number = section.halfDepth;
    function line(t: number): [number, number, number] {
      const c: number = Math.cos(t);
      const s: number = Math.sin(t);
      return [b * c, a * s, a * b + by * Math.hypot(b * c, a * s)];
    }
    const [p, q, r]: [number, number, number] = line(from);
    const [u, w, z]: [number, number, number] = line(to);
    const determinant: number = p * w - q * u;
    return {
      across: (r * w - q * z) / determinant,
      along: (p * z - r * u) / determinant,
    };
  }

  /**
   * The parametric angle at which a tangent from an outside point touches the
   * section's parallel curve: Newton's iteration on the tangent line's equation
   * (see `corner`) from a nearby guess, which picks the root.
   *
   * @param section The section, as for `wrap`.
   * @param point The outside point's lateral and second coordinates.
   * @param by The parallel curve's offset outside the surface, metres.
   * @param guess A parametric angle near the wanted tangent, radians.
   * @returns The tangent's parametric angle, radians.
   */
  export function tangent(
    section: ISection,
    point: IWrap,
    by: number,
    guess: number,
  ): number {
    const a: number = section.halfWidth;
    const b: number = section.halfDepth;
    let t: number = guess;
    for (let k: number = 0; k < NEWTON; k++) {
      const c: number = Math.cos(t);
      const s: number = Math.sin(t);
      const n: number = Math.hypot(b * c, a * s);
      const value: number =
        b * c * point.across + a * s * point.along - a * b - by * n;
      const slope: number =
        -b * s * point.across +
        a * c * point.along -
        (by * (a * a - b * b) * s * c) / n;
      t -= value / slope;
    }
    return t;
  }

  /**
   * The surface's length round the section from the second semi-axis's end (the
   * dorsal line, for a barrel) to a parametric angle down a flank.
   *
   * The point `(a sin t, b cos t)` moves at `√(a² cos² t + b² sin² t)`; its
   * integral has no closed form, so eight panels of five-point Gauss-Legendre
   * quadrature take it, exact for any polynomial of degree nine on a panel.
   *
   * @param section The section.
   * @param angle The parametric angle from the dorsal line, radians.
   * @returns Metres along the surface.
   */
  export function arc(section: ISection, angle: number): number {
    const a: number = section.halfWidth;
    const b: number = section.halfDepth;
    const width: number = angle / PANELS;
    let total: number = 0;
    for (let k: number = 0; k < PANELS; k++) {
      const middle: number = (k + 0.5) * width;
      for (const [node, weight] of GAUSS) {
        const t: number = middle + (node * width) / 2;
        total +=
          (weight * width * Math.hypot(a * Math.cos(t), b * Math.sin(t))) / 2;
      }
    }
    return total;
  }

  /**
   * The parametric angle down a flank whose surface length from the dorsal line
   * is a given length: Newton's iteration on `arc`, whose derivative is the
   * point's speed.
   *
   * @param section The section.
   * @param length The surface length, metres, from zero to half the girth.
   * @returns The parametric angle from the dorsal line, radians.
   */
  export function sweep(section: ISection, length: number): number {
    let t: number = (2 * length) / (section.halfWidth + section.halfDepth);
    for (let k: number = 0; k < NEWTON; k++)
      t -=
        (arc(section, t) - length) /
        Math.hypot(
          section.halfWidth * Math.cos(t),
          section.halfDepth * Math.sin(t),
        );
    return t;
  }

  /** A point round a section, from `wrap`. */
  export interface IWrap {
    /** The lateral coordinate, metres. */
    across: number;

    /** The coordinate along the section's second semi-axis, metres. */
    along: number;
  }

  /**
   * The section grown by a length on both semi-axes, as a breath swells the
   * barrel.
   *
   * @param section The section.
   * @param by The growth, metres.
   * @returns The grown section.
   */
  export function grown(section: ISection, by: number): ISection {
    return {
      halfWidth: section.halfWidth + by,
      halfDepth: section.halfDepth + by,
    };
  }

  /**
   * The solid's volume: the elliptic cylinder and the two half-ellipsoid ends.
   *
   * @param section The section.
   * @param length The axis's length between the ends' centres, metres.
   * @returns Cubic metres.
   */
  export function volume(section: ISection, length: number): number {
    const area: number = Math.PI * section.halfWidth * section.halfDepth;
    return area * length + (4 / 3) * area * section.halfDepth;
  }

  /**
   * The scaled distance of an offset from the axis: one on the surface, less
   * inside.
   *
   * @param section The section.
   * @param offset The point minus its nearest axis point, metres.
   * @param lateral The barrel's unit lateral direction.
   * @returns The offset's lateral share over the half-width and its remaining
   *   share over the half-depth, combined in quadrature.
   */
  export function norm(
    section: ISection,
    offset: IAutoMovieVector3,
    lateral: IAutoMovieVector3,
  ): number {
    const x: number =
      offset.x * lateral.x + offset.y * lateral.y + offset.z * lateral.z;
    const rest: number = Math.sqrt(
      Math.max(
        0,
        offset.x * offset.x + offset.y * offset.y + offset.z * offset.z - x * x,
      ),
    );
    return Math.hypot(x / section.halfWidth, rest / section.halfDepth);
  }

  /**
   * Where a ray from the axis, across it, leaves the barrel's side.
   *
   * @param section The section.
   * @param lateral The barrel's unit lateral direction.
   * @param direction The ray's unit direction, across the axis.
   * @returns The distance from the axis along the ray, metres, and the
   *   surface's unit outward normal there.
   */
  export function surface(
    section: ISection,
    lateral: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): ISurface {
    const reach: number = 1 / norm(section, direction, lateral);
    const x: number =
      direction.x * lateral.x +
      direction.y * lateral.y +
      direction.z * lateral.z;
    // The gradient of the scaled norm at the point: the direction over the half-depth squared, plus the lateral share's excess curvature.
    const depth: number = 1 / (section.halfDepth * section.halfDepth);
    const across: number =
      x * (1 / (section.halfWidth * section.halfWidth) - depth);
    const normal: IAutoMovieVector3 = {
      x: direction.x * depth + lateral.x * across,
      y: direction.y * depth + lateral.y * across,
      z: direction.z * depth + lateral.z * across,
    };
    const length: number = Math.hypot(normal.x, normal.y, normal.z);
    return {
      reach,
      normal: {
        x: normal.x / length,
        y: normal.y / length,
        z: normal.z / length,
      },
    };
  }

  /** Where a ray leaves the barrel, from `surface`. */
  export interface ISurface {
    /** The distance from the axis along the ray, metres. */
    reach: number;

    /** The unit outward normal there. */
    normal: IAutoMovieVector3;
  }

  /**
   * The hull's generating points in the part's frame.
   *
   * @param section The section.
   * @param length The axis's length between the ends' centres, metres.
   * @returns The two cylinder rings, the cap rings and the two poles.
   */
  export function points(
    section: ISection,
    length: number,
  ): IAutoMovieVector3[] {
    const half: number = length / 2;
    const result: IAutoMovieVector3[] = [];
    for (const sign of [-1, 1])
      for (let k: number = 0; k < LATITUDES; k++) {
        const angle: number = (k * Math.PI) / (2 * LATITUDES);
        const shrink: number = Math.cos(angle);
        const y: number = sign * (half + section.halfDepth * Math.sin(angle));
        for (let j: number = 0; j < SIDES; j++)
          result.push(ring(section, shrink, j, y));
      }
    result.push({ x: 0, y: -(half + section.halfDepth), z: 0 });
    result.push({ x: 0, y: half + section.halfDepth, z: 0 });
    return result;
  }

  /** A part of the barrel, as its producer publishes them. */
  export type Part = keyof AutoMovieArchetypeQuadrupedBody.IBarrel;

  /** A quadruped's model as the barrel readers read it. */
  export interface IAnimal {
    /** The producer's archetype name. */
    archetype: string;

    /** What its producer published with it. */
    record?: IAutoMovieArchetypeRecord;

    /** Its parts, at rest or posed. */
    parts: readonly IAutoMovieModelPart[];
  }

  /**
   * A part's barrel as posed, when the producer published that part as one of
   * its barrel's (`AutoMovieArchetypeQuadruped.IRecord.barrel`).
   *
   * @param animal A quadruped, at rest or posed.
   * @param id Any part's id.
   * @returns The barrel, or undefined for a part the record publishes no barrel
   *   of.
   * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
   * @throws {RangeError} When the barrel's part is not transformed.
   */
  export function find(animal: IAnimal, id: string): IBar | undefined {
    const barrel: AutoMovieArchetypeQuadrupedBody.IBarrel =
      QuadrupedRecord(animal).barrel;
    return published(barrel, id) ? posed(animal, id) : undefined;
  }

  /** A posed barrel: its part's frame with the barrel its producer published. */
  export interface IBar {
    /** The rear end's centre, model metres. */
    from: IAutoMovieVector3;

    /** The front end's centre, model metres. */
    to: IAutoMovieVector3;

    /** The axis's length between the ends' centres, metres. */
    length: number;

    /** The section. */
    section: ISection;

    /** The part's frame, unit scale. */
    frame: IAutoMovieTransform;
  }

  /**
   * A barrel as posed: its part's current frame and the section and axis its
   * producer published (`AutoMovieArchetypeQuadruped.IRecord`), which its cell
   * was generated from.
   *
   * @param animal A quadruped, at rest or posed.
   * @param id One of the barrel's parts.
   * @returns The barrel.
   * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
   * @throws {RangeError} When the animal has no transformed part of that id.
   */
  export function posed(animal: IAnimal, id: Part): IBar {
    const barrel: AutoMovieArchetypeQuadrupedBody.IBarrelPart =
      QuadrupedRecord(animal).barrel[id];
    const part: IAutoMovieModelPart | undefined = animal.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    );
    if (part?.transform === undefined || part.transform === null)
      throw new RangeError(`The quadruped has no transformed ${id}`);
    const half: number = barrel.length / 2;
    const frame: IAutoMovieTransform = part.transform;
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      { x: 0, y: half, z: 0 },
    );
    return {
      from: {
        x: frame.translation.x - offset.x,
        y: frame.translation.y - offset.y,
        z: frame.translation.z - offset.z,
      },
      to: {
        x: frame.translation.x + offset.x,
        y: frame.translation.y + offset.y,
        z: frame.translation.z + offset.z,
      },
      length: 2 * half,
      section: { ...barrel.section },
      frame: {
        translation: { ...frame.translation },
        rotation: { ...frame.rotation },
        scale: { ...frame.scale },
      },
    };
  }

  /**
   * The barrel's unit lateral direction in model space.
   *
   * @param bar The posed barrel.
   * @returns The part's own X.
   */
  export function lateral(bar: Pick<IBar, "frame">): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(bar.frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
    });
  }

  /**
   * Vertices on each of the hull's rings. A multiple of four keeps both flanks,
   * the back and the belly on vertices; at 32 the hull's sides lie within 0.5 %
   * of the oval.
   */
  export const SIDES: number = 32;

  /**
   * A ring vertex's direction on the unit circle: index zero is the `+X` flank
   * and a quarter of `SIDES` the second semi-axis, so the extremes are exact.
   *
   * @param j The vertex's index, from zero to `SIDES` exclusive.
   * @returns Its lateral and second coordinates on the unit circle.
   */
  export function vertex(j: number): IWrap {
    const quarter: number = SIDES / 4;
    const turn: number = j % quarter;
    const angle: number = (turn * Math.PI) / (2 * quarter);
    const c: number = turn === 0 ? 1 : Math.cos(angle);
    const s: number = turn === 0 ? 0 : Math.sin(angle);
    const quadrant: number = Math.floor(j / quarter);
    const [across, along]: [number, number] =
      quadrant === 0
        ? [c, s]
        : quadrant === 1
          ? [-s, c]
          : quadrant === 2
            ? [-c, -s]
            : [s, -c];
    return { across, along };
  }

  /*
   * Whether the record publishes a barrel of the part.
   */
  function published(
    barrel: AutoMovieArchetypeQuadrupedBody.IBarrel,
    id: string,
  ): id is Part {
    return Object.hasOwn(barrel, id);
  }

  /*
   * One point of a ring.
   */
  function ring(
    section: ISection,
    shrink: number,
    j: number,
    y: number,
  ): IAutoMovieVector3 {
    const unit: IWrap = vertex(j);
    return {
      x: section.halfWidth * shrink * unit.across,
      y,
      z: section.halfDepth * shrink * unit.along,
    };
  }
}

/*
 * Five-point Gauss-Legendre nodes on [-1, 1] and their weights.
 */
const GAUSS: readonly (readonly [number, number])[] = [
  [0, 128 / 225],
  [-Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, (322 + 13 * Math.sqrt(70)) / 900],
  [Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, (322 + 13 * Math.sqrt(70)) / 900],
  [-Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, (322 - 13 * Math.sqrt(70)) / 900],
  [Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, (322 - 13 * Math.sqrt(70)) / 900],
];

/*
 * Quadrature panels over an arc.
 */
const PANELS: number = 8;

/*
 * Newton steps inverting the arc: from the mean radius's guess each squares
 * the error, so six leave it at rounding.
 */
const NEWTON: number = 6;

/*
 * Rings on each half-ellipsoid end, the cylinder's rim included; the pole
 * closes it.
 */
const LATITUDES: number = 4;
