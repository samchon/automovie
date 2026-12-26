import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConicFieldJet } from "../../geometry/curve/AutoMovieGeometryConicFieldJet";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { smootherstepJet } from "../unit-step/smootherstepJet";
import { CARRY_SOLID_BLEND_RAIL_REPAIR_REACH } from "./CARRY_SOLID_BLEND_RAIL_REPAIR_REACH";
import { CARRY_SOLID_BLEND_RAIL_TURN } from "./CARRY_SOLID_BLEND_RAIL_TURN";
import type { CarrySolidBlendRailScalar } from "./CarrySolidBlendRailScalar";
import type { ICarrySolidBlendRailAcross } from "./ICarrySolidBlendRailAcross";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";
import { carrySolidBlendRailInterval } from "./carrySolidBlendRailInterval";
import { carrySolidBlendRailPhaseJet } from "./carrySolidBlendRailPhaseJet";
import { roundedTangent } from "./roundedTangent";
import { expBinary64, logBinary64 } from "../binary64/binary64Operations";

const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;

/** Co-normal to the registered rail, pointing onto the kept side. */
export function carrySolidBlendRailSquare(
  owner: IAutoMovieSolidSurface,
  rail: ICarrySolidBlendRailChart,
  widths: readonly number[],
  sign: number,
): IAutoMovieResult<ICarrySolidBlendRailAcross | null, IAutoMovieGeometryError, null> {
  if (widths.some((width: number): boolean => width <= 0))
    return { success: true, value: null };
  const chord = periodicConstructionPortField(widths.map(logBinary64));
  const controls: [number, number, number][] = [];
  const count: number = widths.length;
  const step: number = CARRY_SOLID_BLEND_RAIL_TURN / count;
  let maximum: number = 0;
  let maximumTrace: number = 0;
  let minimumEigenvalue: number = Infinity;
  const readOwner1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = owner.jet1;
  for (let i: number = 0; i < count; ++i) {
    const p: readonly [number, number] = rail.at(i * step).p;
    const sample: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readOwner1 !== undefined
      ? readOwner1(p[0], p[1])
      : owner.jet(p[0], p[1]);
    if (!sample.success) return sample;
    const jet: ISolidSurfaceJet1 = sample.value;
    const area = Vector.cross(jet.u, jet.v);
    const determinant: number = Vector.dot(area, area);
    if (determinant <= 0) return { success: true, value: null };
    const a: number = Vector.dot(jet.v, jet.v) / determinant;
    const b: number = -Vector.dot(jet.u, jet.v) / determinant;
    const d: number = Vector.dot(jet.u, jet.u) / determinant;
    controls.push([a, b, d]);
    maximum = Math.max(maximum, a);
    maximumTrace = Math.max(maximumTrace, a + d);
    minimumEigenvalue = Math.min(
      minimumEigenvalue,
      1 / (determinant * (a + d)),
    );
  }
  const tangent = roundedTangent(
    rail,
    count,
    Math.sqrt(maximumTrace / minimumEigenvalue),
  );
  if (tangent === null) return { success: true, value: null };
  const bound: number =
    CARRY_SOLID_BLEND_RAIL_REPAIR_REACH *
      expBinary64(chord.bounds[1]) *
      Math.sqrt(maximum);
  const { add, constant, divide, exp, multiply, sqrt } =
    AutoMovieGeometryConicFieldJet.AD;
  return { success: true, value: {
    bounds: [-bound, bound],
    at: (c: number): ICarrySolidBlendRailCurve => {
      const index: number = carrySolidBlendRailInterval(c, count);
      const clock: number = (c / CARRY_SOLID_BLEND_RAIL_TURN - Math.floor(c / CARRY_SOLID_BLEND_RAIL_TURN)) * count;
      const [w, w1, w2] = smootherstepJet(clock - index);
      const metric = (i: number): CarrySolidBlendRailScalar => {
        const from: number = controls[index]![i]!;
        const delta: number = controls[(index + 1) % count]![i]! - from;
        return carrySolidBlendRailPhaseJet(
          from + w * delta,
          (w1 * delta) / step,
          (w2 * delta) / (step * step),
        );
      };
      const a: CarrySolidBlendRailScalar = metric(0);
      const b: CarrySolidBlendRailScalar = metric(1);
      const d: CarrySolidBlendRailScalar = metric(2);
      const edge = tangent(c);
      const x: CarrySolidBlendRailScalar = carrySolidBlendRailPhaseJet(edge.p[1], edge.d1[1], edge.d2[1]);
      const y: CarrySolidBlendRailScalar = carrySolidBlendRailPhaseJet(-edge.p[0], -edge.d1[0], -edge.d2[0]);
      // The inverse metric stays positive definite. The rounded tangent's
      // error bound keeps this co-normal on the same side of the rail.
      const px: CarrySolidBlendRailScalar = add(multiply(a, x), multiply(b, y));
      const py: CarrySolidBlendRailScalar = add(multiply(b, x), multiply(d, y));
      const length: CarrySolidBlendRailScalar = sqrt(add(multiply(x, px), multiply(y, py)));
      const width: CarrySolidBlendRailScalar = exp(carrySolidBlendRailPhaseJet(...chord.at(c)));
      const scale: CarrySolidBlendRailScalar = divide(
        multiply(constant(sign * CARRY_SOLID_BLEND_RAIL_REPAIR_REACH), width),
        length,
      );
      const u: CarrySolidBlendRailScalar = multiply(scale, px);
      const v: CarrySolidBlendRailScalar = multiply(scale, py);
      return { p: [u[0], v[0]], d1: [u[2], v[2]], d2: [u[5], v[5]] };
    },
  } };
}
