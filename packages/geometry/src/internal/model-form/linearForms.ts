import type {
  IAutoMovieModelShapeBar,
  IAutoMovieModelShapePath,
  IAutoMovieModelShapePlate,
  IAutoMovieModelShapeStrut,
  IAutoMovieModelShapeTube,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64, hypotBinary64, powBinary64 } from "../binary64/binary64Operations";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { bandForms } from "./bandForms";
import { barSegments } from "./barSegments";
import { betweenForm } from "./betweenForm";
import { pathPoints } from "./pathPoints";
import { primitiveForm } from "./primitiveForm";
import { radialForms } from "./radialForms";
import { resolvedEnd } from "./resolvedEnd";

export function linearForms(
  shape: IAutoMovieModelShapeBar | IAutoMovieModelShapePath | IAutoMovieModelShapePlate | IAutoMovieModelShapeStrut,
  moments: boolean = true,
): IModelForm[] {
  const forms: IModelForm[] = [];
  if (shape.type === "path") {
    if (shape.helix && (shape.section || shape.inner !== undefined ||
        shape.radius === undefined || shape.radius <= 0))
      throw new RangeError("A helix needs a solid round bar");
    const points: IAutoMovieVector3[] = pathPoints(shape);
    if (points.length < (shape.closed ? 3 : 2))
      throw new RangeError("Insufficient path endpoints");
    const { radius, inner, section, closed, round } = shape;
    if (section) {
      if (radius !== undefined || round || inner !== undefined)
        throw new RangeError("A flat path has no radius, bore, or round ends");
      return bandForms(points, section, !!closed, moments);
    }
    if (radius === undefined)
      throw new RangeError("Choose a radius or a section for the bars of a path");
    if (shape.helix) {
      // Each chord takes the radius at its far end. The last chord and
      // any continuation use the declared radius without interpolation.
      const count = points.length - shape.points.length;
      const taper = shape.helix.taper ?? 1;
      for (let i = 1; i < points.length; ++i) {
        const r = i >= count || taper === 1
          ? radius
          : radius * (taper * ((count - i) / count) + i / count);
        // A tapered radius can underflow to zero or overflow.
        if (r <= 0 || r === Infinity) throw new RangeError("Unrepresentable helical bar radius");
        forms.push(betweenForm(points[i - 1]!, points[i]!, r, round, undefined, moments));
      }
      return forms;
    }
    if (inner !== undefined) {
      if (inner < 0 || inner >= radius)
        throw new RangeError("Path inner radius must be at least 0 and less than radius");
      if (inner > 0 && round)
        throw new RangeError("Only round bars with flat ends can have a bore");
    }
    if (closed) points.push(points[0]!);
    if (inner !== undefined && inner > 0) {
      for (let i: number = 1; i < points.length; ++i) {
        for (const sector of hollowBetweenForms(points[i - 1]!, points[i]!, radius, inner, moments))
          forms.push(sector);
      }
      return forms;
    }
    for (let i: number = 1; i < points.length; ++i)
      forms.push(betweenForm(points[i - 1]!, points[i]!, radius, round, undefined, moments));
    return forms;
  }
  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  if (shape.type === "bar") {
    const bend: number = shape.bend ?? 0;
    const span: number = Math.sqrt(
      (shape.length - bend) * (shape.length + bend),
    );
    const segments: number = shape.segments ?? barSegments(shape, span);
    if (span <= 0 || (shape.taper ?? 1) <= 0 || !Number.isSafeInteger(segments)
      || segments <= 0 || segments >= 0xffffffff) throw new RangeError("Invalid bar dimensions");
    let a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let i: number = 1; i <= segments; ++i) {
      const t: number = i / segments;
      const b: IAutoMovieVector3 = { x: 0, y: t * span, z: -bend * t * t };
      const factor: number = 1 +
        ((shape.taper ??
        1) -
        1) * (i -
        0.5) / segments;
      forms.push(
        betweenForm(
          a,
          b,
          { width: shape.width * factor, depth: shape.depth * factor },
          false,
          across,
          moments,
        ),
      );
      a = b;
    }
    return forms;
  }
  let a: IAutoMovieVector3 = resolvedEnd(shape.from);
  let b: IAutoMovieVector3 = resolvedEnd(shape.to);
  const direction: IAutoMovieVector3 = subtract(b, a);
  const height: number = length(direction);
  if (shape.type === "plate") {
    const x: IAutoMovieVector3 = shape.across ?? across;
    const up: IAutoMovieVector3 = normalize(cross(direction, x));
    if (length(up) <= 0)
      throw new RangeError("A plate requires independent run and width directions");
    const sideSign: number = shape.lies === "above" ? 1 : -1;
    if (shape.sagitta !== undefined) {
      const sagitta: number = shape.sagitta;
      const width: number = shape.width;
      const thickness: number = shape.thickness;
      if (
        width <= 0 || width === Infinity ||
        thickness <= 0 || thickness === Infinity ||
        height === 0 || height === Infinity
      )
        throw new RangeError("A curved plate requires positive finite dimensions");
      if (sagitta <= 0 || sagitta > width / 2)
        throw new RangeError("Plate sagitta must be positive and at most half the width");
      const halfWidth: number = width / 2;
      const outerRadius: number = (sagitta * sagitta + halfWidth * halfWidth) / (2 * sagitta);
      const innerRadius: number = outerRadius - thickness;
      if (innerRadius <= 0)
        throw new RangeError("Plate thickness must be less than the outer arc radius");
      const halfDeg: number = (2 * atan2Binary64(sagitta, halfWidth)) * (180 / Math.PI);
      const lineMid: IAutoMovieVector3 = scale(add(a, b), 0.5);
      const arcCenter: IAutoMovieVector3 = add(lineMid, scale(up, sideSign * outerRadius));
      const arcFrame = facing(arcCenter, direction, scale(up, -sideSign));
      const halfHeight: number = height / 2;
      const sectors: IModelForm[] = radialForms(
        {
          type: "tube",
          stations: [
            { y: -halfHeight, outer: outerRadius, inner: innerRadius },
            { y: halfHeight, outer: outerRadius, inner: innerRadius },
          ],
          arc: { from: -halfDeg, to: halfDeg },
        },
        () => {},
        moments,
      );
      return sectors.map((sector): IModelForm => ({
        ...sector,
        frame: compose(arcFrame, sector.frame),
      }));
    }
    const center: IAutoMovieVector3 = scale(
      add(
        add(a, b),
        scale(up, sideSign * shape.thickness),
      ),
      0.5,
    );
    return [
      primitiveForm(
        {
          type: "box",
          width: shape.width,
          height: shape.thickness,
          depth: height,
        },
        facing(center, up, cross(up, direction)),
        moments,
      ),
    ];
  }
  if (shape.wall !== undefined) {
    if (
      shape.radius !== undefined ||
      shape.section !== undefined ||
      shape.length !== undefined ||
      shape.rim !== undefined ||
      shape.round ||
      shape.vanish ||
      shape.clear !== undefined
    )
      throw new RangeError("A walled strut cannot combine with radius, section, length, rim, round, vanish, or clear");
    if (height === 0 || height === Infinity)
      throw new RangeError("A walled strut requires distinct endpoints");
    const fromOuter: number = shape.wall.from.outer;
    const fromInner: number = shape.wall.from.inner ?? 0;
    const toOuter: number = shape.wall.to.outer;
    const toInner: number = shape.wall.to.inner ?? 0;
    if (
      fromInner < 0 || fromInner >= fromOuter || fromOuter === Infinity ||
      toInner < 0 || toInner >= toOuter || toOuter === Infinity
    )
      throw new RangeError("Walled strut radii must be finite with 0 <= inner < outer");
    let extend: number = 0;
    if (shape.wall.overlap !== undefined) {
      const { normal, depth } = shape.wall.overlap;
      const nLen: number = length(normal);
      if (nLen === 0 || nLen === Infinity)
        throw new RangeError("Walled strut overlap requires a finite nonzero plane normal");
      if (depth < 0 || depth === Infinity)
        throw new RangeError("Walled strut overlap depth must be finite and nonnegative");
      const dirUnit: IAutoMovieVector3 = scale(direction, 1 / height);
      const nUnit: IAutoMovieVector3 = scale(normal, 1 / nLen);
      const cosTheta: number = Math.abs(dot(dirUnit, nUnit));
      if (cosTheta === 0)
        throw new RangeError("Walled strut overlap plane normal must have a nonzero axial component");
      const sinTheta: number = length(cross(dirUnit, nUnit));
      extend = (fromOuter * sinTheta) / cosTheta + depth;
      // A nearly tangent plane overflows the quotient.
      if (extend === Infinity)
        throw new RangeError("Walled strut overlap extension overflowed binary64");
    }
    const start: IAutoMovieVector3 =
      extend > 0 ? subtract(a, scale(direction, extend / height)) : a;
    const totalHeight: number = height + extend;
    const midpoint: IAutoMovieVector3 = scale(add(start, b), 0.5);
    const frame =
      direction.y === 0
        ? facing(midpoint, direction, { x: 0, y: 1, z: 0 })
        : of(midpoint, shortestArcBetween({ x: 0, y: 1, z: 0 }, direction));
    const halfHeight: number = totalHeight / 2;
    const strutWall: IAutoMovieModelShapeTube = {
      type: "tube",
      stations: [
        { y: -halfHeight, outer: fromOuter, inner: fromInner },
        { y: halfHeight, outer: toOuter, inner: toInner },
      ],
    };
    const sectors: IModelForm[] = radialForms(strutWall, () => {}, moments);
    // All sectors of this straight tube share the same centered generating frame.
    return sectors.map((sector, index): IModelForm => ({
      ...sector,
      frame,
      ...(index === 0 && { strutWall }),
    }));
  }
  if (shape.vanish) {
    if (shape.length || shape.rim || shape.clear || typeof shape.radius === "object" ||
      (shape.section === undefined) === (shape.radius === undefined))
      throw new RangeError("Only a fixed-profile bar can vanish");
    if (!height) return [];
  }
  if (shape.clear)
    throw new RangeError("A strut is moved clear before it is drawn");
  let profile = shape.section ?? shape.radius;
  if (typeof profile === "object" && "density" in profile) {
    if (profile.mass === undefined || profile.mass <= 0 || profile.density <= 0 ||
      (profile.minimum !== undefined &&
        profile.minimum <= 0) || shape.round || shape.rim || shape.vanish)
      throw new RangeError("Weigh a solid flat-ended cylinder before sizing");
    const areaHeight = profile.mass / (Math.PI * profile.density);
    const radius = shape.length
      ? powBinary64(areaHeight / shape.length.radii, 1 / 3)
      : Math.sqrt(areaHeight / height);
    profile = Math.max(profile.minimum ?? 0, radius);
  }
  if (profile === undefined || (!!shape.section &&
    shape.radius !== undefined))
    throw new RangeError("Choose one strut profile");
  let span: number = height;
  if (shape.length) {
    if (typeof profile !== "number" || height <= 0)
      throw new RangeError("A radial length needs a round straight bar");
    if (shape.length.radii <= 0)
      throw new RangeError("A radial length must be positive");
    span = profile * shape.length.radii;
    // The product can underflow to zero or overflow.
    if (span <= 0 || span === Infinity)
      throw new RangeError("A radial length must be finite and positive");
    b = add(a, scale(direction, span / height));
  }
  if (shape.rim) {
    if (shape.round || span <= 0)
      throw new RangeError("A rim needs a flat-ended straight bar");
    const absDy: number = Math.abs(direction.y);
    if (absDy === 0)
      throw new RangeError("No finite strut rim meets the specified level");
    let offset: number;
    if (typeof profile === "number") {
      offset = (profile * hypotBinary64(direction.x, direction.z)) / absDy;
    } else {
      if (profile.across && length(normalize(cross(direction, profile.across))) <= 0)
        throw new RangeError("The width of a square bar cannot run along it");
      const rot = profile.across
        ? facing({ x: 0, y: 0, z: 0 }, direction, profile.across).rotation
        : shortestArcBetween({ x: 0, y: 1, z: 0 }, direction);
      const xAxis = rotateVector(rot, { x: 1, y: 0, z: 0 });
      const zAxis = rotateVector(rot, { x: 0, y: 0, z: 1 });
      const halfVert: number =
        0.5 * profile.width * Math.abs(xAxis.y) +
        0.5 * profile.depth * Math.abs(zAxis.y);
      offset = (halfVert * height) / absDy;
    }
    const totalTrim: number = shape.rim === "both" ? 2 * offset : offset;
    // A nearly level bar overflows the offset, which then exceeds the span as well.
    if (totalTrim >= span)
      throw new RangeError("No finite strut rim meets the specified level");
    if (shape.rim === "from" || shape.rim === "both")
      a = add(a, scale(direction, offset / height));
    if (shape.rim === "to" || shape.rim === "both")
      b = subtract(b, scale(direction, offset / height));
  }
  if (typeof profile === "number") {
    // The trim uses the extreme point of a circular rim. Put opposite hull
    // vertices on that vertical diameter so the facets reach the same levels.
    const across = shape.rim && (a.x !== b.x || a.z !== b.z)
      ? { x: 0, y: 1, z: 0 }
      : undefined;
    return [betweenForm(a, b, profile, shape.round, across, moments)];
  }
  const { across: wide, ...sizes } = profile;
  if (wide && length(normalize(cross(direction, wide))) <= 0)
    throw new RangeError("The width of a square bar cannot run along it");
  return [betweenForm(a, b, sizes, shape.round, wide, moments)];
}

/** Place hollow flat-ended tube sectors along the segment from `a` to `b`. */
function hollowBetweenForms(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  outer: number,
  inner: number,
  moments: boolean,
): IModelForm[] {
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const dz: number = b.z - a.z;
  const ax: number = dx < 0 ? -dx : dx;
  const ay: number = dy < 0 ? -dy : dy;
  const az: number = dz < 0 ? -dz : dz;
  const max: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
  const height: number =
    max === 0
      ? 0
      : max > 1e-150 && max < 1e150
        ? Math.sqrt(dx * dx + dy * dy + dz * dz)
        : hypotBinary64(dx, dy, dz);
  if (height <= 0) throw new RangeError("A bar needs distinct endpoints");
  const direction: IAutoMovieVector3 = { x: dx, y: dy, z: dz };
  const midpoint: IAutoMovieVector3 = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
  };
  const frame =
    dy === 0
      ? facing(midpoint, direction, { x: 0, y: 1, z: 0 })
      : of(midpoint, shortestArcBetween({ x: 0, y: 1, z: 0 }, direction));
  const half: number = height / 2;
  const sectors: IModelForm[] = radialForms(
    {
      type: "tube",
      stations: [
        { y: -half, outer, inner },
        { y: half, outer, inner },
      ],
    },
    () => {},
    moments,
  );
  return sectors.map((sector): IModelForm => ({
    ...sector,
    frame: compose(frame, sector.frame),
  }));
}
