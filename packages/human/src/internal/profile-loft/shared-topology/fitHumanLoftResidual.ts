import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftField } from "./IHumanLoftField";
import { crossHumanLoft } from "./crossHumanLoft";
import { projectHumanFibre } from "./projectHumanFibre";
import { resolveHumanSupport } from "./resolveHumanSupport";

type Field = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>;
type Reading = ReturnType<Field>;

interface ICorrection {
  readonly distance: number;
  /** Additive gradient before normalization. */
  readonly slope: AutoMovieVector3Tuple;
}

interface IFit {
  readonly residual: number;
  readonly accepted: boolean;
  readonly refusal?: string;
  readonly reading: Reading;
  readonly field: Field;
  readonly correction?: (p: AutoMovieVector3Tuple) => ICorrection;
  readonly correct?: (p: AutoMovieVector3Tuple, reading: Reading) => Reading;
}

/**
 * Fit one measured site in the chart of its own tape. At the site and
 * at the two nearby normal supports the scalar correction is -g(site).
 * It therefore preserves the normal slope. The neighbouring rails are
 * zero guards, with zero derivative on both ends of each Hermite span.
 * A fibre never supplies a constraint to the other side or another chart.
 */
export function fitHumanLoftResidual(
  field: IHumanLoftField,
  point: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  owner: string,
  span: number,
  tolerance: number,
  projection?: AutoMovieGeometryLoftAssembly.IProjection,
): IFit {
  // A clear ball agrees with the complete field at the measured point,
  // even when its line later needs a continuation on the full assembly.
  const isolated = projection ? null : projectHumanFibre.isolate(field, point, axis, span, tolerance, owner);
  const centre = (isolated ?? field)(point);
  const residual = centre.distance;
  const slope: number = centre.normal[0] * axis[0] + centre.normal[1] * axis[1] + centre.normal[2] * axis[2];
  const refuse = (refusal: string): IFit => ({ residual, accepted: false, field, reading: centre, refusal });
  if (centre.part !== owner) return refuse(`the measured point belongs to ${centre.part}`);
  if (slope <= 0) return refuse(`the original outward slope is ${slope}`);
  const within = Math.abs(residual) <= tolerance * slope;
  if (!within && span <= 2 * Math.abs(residual))
    return refuse(`the residual reaches beyond the ${span / 2} mm support`);
  const query = projection ? undefined : projectHumanFibre(field, point, axis, span, tolerance, owner, isolated);
  projection ??= query?.section;
  const base = query?.field ?? field;
  const read: Field = (p) => p === point ? centre : base(p);
  if (within) {
    if (projection) {
      const witness = crossHumanLoft(
        read, point, axis, Math.min(span, tolerance), tolerance, projection, owner, undefined, new Set([owner]),
      );
      if (!witness.resolved) return refuse("the measured site has no outward crossing on its own chart");
    }
    return { residual, accepted: true, field, reading: centre };
  }
  if (projection) {
    // Both normal guards must belong to this same exposed sheet. A second
    // entry would let the correction seal a passage or reach a facing wall.
    const local = projection.boundaries.filter(({ t }) => Math.abs(t) <= span);
    if (local.length !== 1 || !local[0]!.exit || local[0]!.cut || local[0]!.part !== owner)
      return refuse(`${local.length} crossings in the ${span} mm support do not isolate the measured chart`);
    if (Math.abs(local[0]!.t) >= span / 2)
      return refuse(`the original chart crosses at ${local[0]!.t} mm outside the constant correction`);
    if (!resolveHumanSupport(read, projection, point, axis, span / 2, owner))
      return refuse("the supporting section has no isolated continuation on the original chart");
  }
  const along = (t: number) => read([
    point[0] + t * axis[0],
    point[1] + t * axis[1],
    point[2] + t * axis[2],
  ]);
  for (const sign of [-1, 1]) {
    const side = along(sign * span / 2);
    const guard = along(sign * span);
    if (side.part !== owner || guard.part !== owner)
      return refuse(`the support and guard at ${sign * span / 2} and ${sign * span} mm reach ${side.part} and ${guard.part}`);
    if (sign * side.distance <= 0 || sign * guard.distance <= 0)
      return refuse(`the original sheet does not separate its normal supports at ±${span / 2} mm`);
    if (sign * (side.distance - residual) <= tolerance || sign * (guard.distance - side.distance) <= tolerance)
      return refuse(`the support and guard distances ${side.distance} and ${guard.distance} mm do not increase outwards`);
    for (const { normal } of [centre, side, guard]) {
      const slope = normal[0] * axis[0] + normal[1] * axis[1] + normal[2] * axis[2];
      // The maximum derivative of the cubic guard ramp is 3/span.
      if (slope <= 3 * Math.abs(residual) / span)
        return refuse(`outward slope ${slope} does not exceed the guard derivative ${3 * Math.abs(residual) / span}`);
    }
  }
  const correction = (p: AutoMovieVector3Tuple): ICorrection => {
    const dx: number = p[0] - point[0], dy: number = p[1] - point[1], dz: number = p[2] - point[2];
    const r: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (r >= span) return { distance: 0, slope: [0, 0, 0] };
    if (r <= span / 2) return { distance: -residual, slope: [0, 0, 0] };
    const t: number = 2 * r / span - 1;
    const gradient: number = 12 * residual * t * (1 - t) / (span * r);
    return {
      distance: -residual * (1 - t) * (1 - t) * (1 + 2 * t),
      slope: [gradient * dx, gradient * dy, gradient * dz],
    };
  };
  const correct = (p: AutoMovieVector3Tuple, reading: Reading): Reading => {
    if (reading.part !== owner) return reading;
    const delta: ICorrection = correction(p);
    if (delta.distance === 0) return reading;
    const x: number = reading.normal[0] + delta.slope[0];
    const y: number = reading.normal[1] + delta.slope[1];
    const z: number = reading.normal[2] + delta.slope[2];
    const length: number = Math.sqrt(x * x + y * y + z * z);
    return { ...reading, distance: reading.distance + delta.distance, normal: [x / length, y / length, z / length] };
  };
  // The two outer guard pairs constrain the extent of the correction.
  // The retained site must also have a material exit in its own error
  // interval after the correction, including on a continued section.
  const corrected: Field = (p) => correct(p, p === point ? centre : field(p));
  const guard: number = Math.min(span / 2, tolerance);
  for (const sign of [-1, 1]) {
    const side = along(sign * guard);
    // Both probes are in the constant part of the correction. A
    // different root, even on the same drawing, cannot certify this site.
    if (side.part !== owner || sign * (side.distance - residual) <= 0)
      return refuse("the corrected tape has no signed outward crossing within the projection limit");
  }
  return { residual, accepted: true, correction, correct, reading: correct(point, centre), field: corrected };
}
