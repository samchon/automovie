import type {
  IAutoMovieSurfaceCurveRig,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const through: IAutoMovieVector3[] = curve.through ?? [];
  const n: number = through.length + 2;
  const transport: IAutoMovieSweepTransport = transportSweepSpine(n, false);
  const rest: Float64Array = Float64Array.from(
    through.flatMap((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]),
  );
  // the declared normal and direction at rest, then as turned for the current pose
  const declared: Float64Array = new Float64Array(6);
  if (curve.normal !== undefined)
    declared.set([curve.normal.x, curve.normal.y, curve.normal.z], 0);
  if (curve.direction !== undefined)
    declared.set([curve.direction.x, curve.direction.y, curve.direction.z], 3);
  const turned: Float64Array = declared.slice();
  const unit: Float64Array = new Float64Array(6);
  const scratch: Float64Array = new Float64Array(9);
  const moving: boolean = bone >= 0 && bones !== null;

  function normalize(at: number): void {
    const size: number = Math.hypot(
      turned[at]!,
      turned[at + 1]!,
      turned[at + 2]!,
    );
    for (let a: number = 0; a < 3; ++a) unit[at + a] = turned[at + a]! / size;
  }
  if (curve.normal !== undefined) normalize(0);
  if (curve.direction !== undefined) normalize(3);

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
      Math.hypot(target[0]!, target[1]!, target[2]!) <= RIG_SURFACE_CURVE_FLAT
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
    if (moving) {
      bones!.turn(bone, declared, 0, turned, 0);
      bones!.turn(bone, declared, 3, turned, 3);
      if (curve.normal !== undefined) normalize(0);
      if (curve.direction !== undefined) normalize(3);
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
    if (curve.normal === undefined)
      throw new Error(
        `curve ${name} needs a normal to be part of this bridge loop`,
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
    const length: number = Math.hypot(out[at]!, out[at + 1]!, out[at + 2]!);
    for (let a: number = 0; a < 3; ++a) out[at + a] = out[at + a]! / length;
  }
  function direction(out: Float64Array, at: number): void {
    if (curve.direction === undefined)
      throw new Error(
        `curve ${name} needs a direction to be part of this bridge loop`,
      );
    for (let a: number = 0; a < 3; ++a) out[at + a] = unit[3 + a]!;
  }
  return {
    update,
    point: (t: number, out: Float64Array, at: number): void =>
      transport.point(t, out, at),
    normal,
    direction,
  };
}
