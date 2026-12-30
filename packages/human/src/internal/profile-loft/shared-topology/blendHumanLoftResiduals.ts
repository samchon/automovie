import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { fitHumanLoftResidual } from "./fitHumanLoftResidual";

type Field = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>;
type Fit = ReturnType<typeof fitHumanLoftResidual>;

interface ISupport {
  readonly weight: number;
  readonly gradient: AutoMovieVector3Tuple;
  readonly correction: NonNullable<Fit["correction"]>;
}

/**
 * Extend a measured correction only along adjacent fibres of this chart.
 *
 * Use inverse squared chord weights with a double zero at the next rail.
 * They are constant along a fibre. Their transverse derivatives and the
 * radial guards both contribute to the slope of the corrected sheet.
 */
export function blendHumanLoftResiduals(
  field: Field,
  owner: string,
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  reach: number,
  section: AutoMovieGeometryLoftAssembly.IProjection | undefined,
  sites: ReadonlySet<number>,
  position: (site: number) => AutoMovieVector3Tuple,
  radiiSquared: Float64Array,
  fits: ReadonlyMap<number, Fit>,
): Field {
  let crossing: number = 0;
  if (section) {
    if (section.ambiguous) return field;
    const local = section.boundaries.filter(({ t }) => Math.abs(t) <= reach);
    if (local.length !== 1 || !local[0]!.exit || local[0]!.cut || local[0]!.part !== owner) return field;
    crossing = local[0]!.t;
  }
  const at = (t: number): AutoMovieVector3Tuple => [
    origin[0] + t * axis[0], origin[1] + t * axis[1], origin[2] + t * axis[2],
  ];
  // A neighbouring fibre can face a fold even when the measured one
  // was regular. Use its own uncorrected slope and two material guards.
  const inside = field(at(-reach));
  const middle = field(at(crossing));
  const outside = field(at(reach));
  if (inside.distance >= 0 || outside.distance <= 0) return field;
  let slope = Infinity;
  for (const reading of [inside, middle, outside]) {
    if (reading.part !== owner) return field;
    const normal = reading.normal;
    slope = Math.min(slope, normal[0] * axis[0] + normal[1] * axis[1] + normal[2] * axis[2]);
  }
  if (slope <= 0) return field;
  const supports: ISupport[] = [];
  let total: number = 1;
  const derivative: AutoMovieVector3Tuple = [0, 0, 0];
  for (const id of sites) {
    const fit = fits.get(id);
    const correct = fit?.correction;
    if (!fit || !correct) continue;
    const centre: AutoMovieVector3Tuple = position(id);
    const x: number = origin[0] - centre[0];
    const y: number = origin[1] - centre[1];
    const z: number = origin[2] - centre[2];
    const radius2: number = radiiSquared[id]!;
    const magnitude: number = Math.abs(fit.residual);
    // Weights are constant along the fibre. If each contributor keeps
    // both signs and a positive slope, their convex blend does too.
    if (3 * magnitude >= slope * Math.sqrt(radius2) ||
        magnitude >= Math.min(-inside.distance, outside.distance)) continue;
    const s: number = (x * x + y * y + z * z) / radius2;
    if (s <= 0 || s >= 1) continue;
    const weight: number = (1 - s) * (1 - s) / s;
    const scale: number = 2 * (1 - 1 / (s * s)) / radius2;
    const along: number = x * axis[0] + y * axis[1] + z * axis[2];
    const gradient: AutoMovieVector3Tuple = [
      scale * (x - along * axis[0]), scale * (y - along * axis[1]), scale * (z - along * axis[2]),
    ];
    supports.push({ weight, gradient, correction: correct });
    total += weight;
    for (let k: number = 0; k < 3; ++k) derivative[k]! += gradient[k]!;
  }
  if (!supports.length) return field;
  return (p) => {
    const base = field(p);
    if (base.part !== owner) return base;
    let shift: number = 0;
    const normal: AutoMovieVector3Tuple = [...base.normal];
    for (const { weight, gradient, correction } of supports) {
      const { distance, slope } = correction(p);
      shift += distance * weight / total;
      for (let k: number = 0; k < 3; ++k)
        normal[k]! += (weight * slope[k]! + distance * gradient[k]!) / total;
    }
    for (let k: number = 0; k < 3; ++k) normal[k]! -= shift * derivative[k]! / total;
    const [x, y, z] = normal;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (length === 0) return { ...base, distance: base.distance + shift, normal };
    return { ...base, distance: base.distance + shift, normal: [x / length, y / length, z / length] };
  };
}
