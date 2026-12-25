import type {
  IAutoMovieSurfaceCurveRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IAutoMovieSurfacePoint } from "../../geometry/surface/IAutoMovieSurfacePoint";
import type { IAutoMovieRigSurfaceCurve } from "../../geometry/sweep/IAutoMovieRigSurfaceCurve";
import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";
import { transportSweepSpine } from "../mesh-sweep/transportSweepSpine";
import { RIG_SURFACE_CURVE_FLAT } from "./RIG_SURFACE_CURVE_FLAT";

/** Compile a network curve for per-pose evaluation. */
export function rigSurfaceCurve(
  props: IAutoMovieRigSurfaceCurve.IProps,
): IAutoMovieSurfaceCurveRig {
  const { name, curve, from, to, bone, bones } = props;
  const through: IAutoMovieVector3[] = curve.through;
  const n: number = through.length + 2;
  const transport: IAutoMovieSweepTransport = transportSweepSpine(n, false);
  const rest: Float64Array = Float64Array.from(
    through.flatMap((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]),
  );
  // the vector the curve's rule declares, at rest, then as turned for the current pose
  const vector: IAutoMovieVector3 | null = curve.type === "across"
    ? curve.normal
    : curve.type === "along"
      ? curve.direction
      : null;
  const declared: Float64Array = new Float64Array(3);
  if (vector !== null) declared.set([vector.x, vector.y, vector.z]);
  const turned: Float64Array = declared.slice();
  const unit: Float64Array = new Float64Array(3);
  const scratch: Float64Array = new Float64Array(9);
  const moving: boolean = bone >= 0 && bones !== null;

  function normalize(): void {
    const size: number = hypotBinary64(turned[0]!, turned[1]!, turned[2]!);
    for (let a: number = 0; a < 3; ++a) unit[a] = turned[a]! / size;
  }
  if (vector !== null) normalize();

  // an end on a sweep: the spline's own direction there less its part along the sweep's normal
  function flatten(
    end: IAutoMovieSurfacePoint,
    u: number,
    target: Float64Array,
  ): void {
    if (end.probe === null) return;
    transport.tangent(u, scratch, 0);
    const p: number = 6 * end.probe.slot;
    const normal: Float64Array = end.probe.rig.probes;
    const dot: number =
      scratch[0]! * normal[p]! +
      scratch[1]! * normal[p + 1]! +
      scratch[2]! * normal[p + 2]!;
    for (let a: number = 0; a < 3; ++a)
      target[a] = scratch[a]! - normal[p + a]! * dot;
    if (
      hypotBinary64(target[0]!, target[1]!, target[2]!) <= RIG_SURFACE_CURVE_FLAT
    )
      throw new Error(`curve ${name} meets a sweep along its normal`);
  }
  function update(): void {
    from.write(transport.points, 0);
    to.write(transport.points, 3 * (n - 1));
    for (let k: number = 0; k < through.length; ++k)
      if (moving)
        bones!.apply(bone, rest, 3 * k, transport.points, 3 * (k + 1));
      else
        for (let a: number = 0; a < 3; ++a)
          transport.points[3 * (k + 1) + a] = rest[3 * k + a]!;
    if (moving && vector !== null) {
      bones!.turn(bone, declared, 0, turned, 0);
      normalize();
    }
    transport.start.fill(0);
    transport.end.fill(0);
    transport.update();
    if (from.probe === null && to.probe === null) return;
    flatten(from, 0, transport.start);
    flatten(to, 1, transport.end);
    transport.update();
  }
  // the unit normal at a node: its sweep's, or the declared one off a sweep
  function endNormal(end: IAutoMovieSurfacePoint, at: number): void {
    if (end.probe === null)
      for (let a: number = 0; a < 3; ++a) scratch[at + a] = turned[a]!;
    else
      for (let a: number = 0; a < 3; ++a)
        scratch[at + a] = end.probe.rig.probes[6 * end.probe.slot + a]!;
  }
  function normal(t: number, out: Float64Array, at: number): void {
    if (curve.type !== "across")
      throw new Error(
        `curve ${name} must be an across curve to be part of this bridge loop`,
      );
    // the declared normal holds at mid-curve; toward an end on a sweep it turns to that sweep's own normal there
    for (let a: number = 0; a < 3; ++a) scratch[a] = unit[a]!;
    endNormal(t < 0.5 ? from : to, 3);
    if (from.probe === null && t < 0.5)
      for (let a: number = 0; a < 3; ++a) scratch[3 + a] = scratch[a]!;
    if (to.probe === null && t >= 0.5)
      for (let a: number = 0; a < 3; ++a) scratch[3 + a] = scratch[a]!;
    const w: number = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
    for (let a: number = 0; a < 3; ++a)
      out[at + a] =
        t < 0.5
          ? scratch[3 + a]! + (scratch[a]! - scratch[3 + a]!) * w
          : scratch[a]! + (scratch[3 + a]! - scratch[a]!) * w;
    const length: number = hypotBinary64(out[at]!, out[at + 1]!, out[at + 2]!);
    for (let a: number = 0; a < 3; ++a) out[at + a] = out[at + a]! / length;
  }
  function direction(out: Float64Array, at: number): void {
    if (curve.type !== "along")
      throw new Error(
        `curve ${name} must be an along curve to be part of this bridge loop`,
      );
    for (let a: number = 0; a < 3; ++a) out[at + a] = unit[a]!;
  }
  return {
    update,
    point: (t: number, out: Float64Array, at: number): void =>
      transport.point(t, out, at),
    normal,
    direction,
  };
}
