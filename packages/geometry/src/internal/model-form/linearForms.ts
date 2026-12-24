import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeBar,
  IAutoMovieModelShapePath,
  IAutoMovieModelShapePlate,
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import { facing } from "../rigid-transforms/transform/facing";
import {
  add,
  cross,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { bandForms } from "./bandForms";
import { barSegments } from "./barSegments";
import { betweenForm } from "./betweenForm";
import { ellipsePoints } from "./ellipsePoints";
import { primitiveForm } from "./primitiveForm";

export function linearForms(
  shape: IAutoMovieModelShapeBar | IAutoMovieModelShapePath | IAutoMovieModelShapePlate | IAutoMovieModelShapeStrut,
): IModelForm[] {
  const forms: IModelForm[] = [];
  if (shape.type === "path") {
    const points: IAutoMovieVector3[] = [];
    for (const p of shape.points)
      if ("center" in p)
        for (const { x, y } of ellipsePoints(p)) points.push({ x, y, z: 0 });
      else points.push("part" in p ? resolved(p) : p);
    if (points.length < (shape.closed ? 3 : 2))
      throw new RangeError("Insufficient path endpoints");
    const { radius, section, closed, round } = shape;
    if (section) {
      if (radius !== undefined || round)
        throw new RangeError("A flat path has no radius and no round ends");
      return bandForms(points, section, !!closed);
    }
    if (radius === undefined)
      throw new RangeError("Choose a radius or a section for the bars of a path");
    if (closed) points.push(points[0]!);
    for (let i: number = 1; i < points.length; ++i)
      forms.push(betweenForm(points[i - 1]!, points[i]!, radius, round));
    return forms;
  }
  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  if (shape.type === "bar") {
    // MuJoCo 8de9b4e4e3 src/user/user_composite.cc:247-313,318-447.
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
        ),
      );
      a = b;
    }
    return forms;
  }
  let a: IAutoMovieVector3 = resolved(shape.from);
  let b: IAutoMovieVector3 = resolved(shape.to);
  const direction: IAutoMovieVector3 = subtract(b, a);
  const height: number = length(direction);
  if (shape.type === "plate") {
    const x: IAutoMovieVector3 = shape.across ?? across;
    const up: IAutoMovieVector3 = normalize(cross(direction, x));
    if (length(up) <= 0)
      throw new RangeError("A plate requires independent run and width directions");
    const center: IAutoMovieVector3 = scale(
      add(
        add(a, b),
        scale(up, shape.lies === "above" ? shape.thickness : -shape.thickness),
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
      ),
    ];
  }
  if (shape.vanish) {
    if (shape.length || shape.rim || shape.scale || shape.clear || typeof shape.radius === "object" ||
      (shape.section === undefined) === (shape.radius === undefined))
      throw new RangeError("Only a fixed-profile bar can vanish");
    if (!height) return [];
  }
  if (shape.clear || shape.scale)
    throw new RangeError("A strut chain requires clearance or floor resolution");
  let profile = shape.section ?? shape.radius;
  if (typeof profile === "object" && "density" in profile) {
    if (profile.mass === undefined || profile.mass <= 0 || profile.density <= 0 ||
      (profile.minimum !== undefined &&
        profile.minimum <= 0) || shape.round || shape.rim || shape.vanish)
      throw new RangeError("Weigh a solid flat-ended cylinder before sizing");
    const areaHeight = profile.mass / (Math.PI * profile.density);
    const radius = shape.length
      ? Math.cbrt(areaHeight / shape.length.radii)
      : Math.sqrt(areaHeight / height);
    profile = Math.max(profile.minimum ?? 0, radius);
  }
  if (profile === undefined || (!!shape.section &&
    shape.radius !== undefined))
    throw new RangeError("Choose one strut profile");
  if (shape.length || shape.rim) {
    if (typeof profile !== "number" || height <= 0)
      throw new RangeError("A rim needs a round straight bar");
    if (shape.length) {
      if (shape.length.radii <= 0)
        throw new RangeError("A radial length must be positive");
      b = add(a, scale(direction, profile * shape.length.radii / height));
    }
    if (shape.rim) {
      const offset: number = profile * Math.hypot(direction.x, direction.z) /
        Math.abs(direction.y);
      if (offset >= height)
        throw new RangeError("No finite strut rim meets the specified level");
      if (shape.rim === "from") a = add(a, scale(direction, offset / height));
      else b = subtract(b, scale(direction, offset / height));
    }
  }
  if (typeof profile === "number")
    return [betweenForm(a, b, profile, shape.round)];
  const { across: wide, ...sizes } = profile;
  if (wide && length(normalize(cross(direction, wide))) <= 0)
    throw new RangeError("The width of a square bar cannot run along it");
  return [betweenForm(a, b, sizes, shape.round, wide)];

  function resolved(anchor: IAutoMovieModelAnchor): IAutoMovieVector3 {
    if (anchor.part !== null)
      throw new RangeError("Resolve bar endpoints before constructing their common form");
    return { x: 0, y: 0, z: 0, ...anchor.offset };
  }
}
