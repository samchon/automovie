import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { ADDITION_SHARE } from "../motion-addition/ADDITION_SHARE";
import { statedRates } from "../staging-reporting/statedRates";
import type { ITimed } from "./ITimed";

/**
 * A wave can reach zero at speed. Meet that tangent from the idle side
 * of an otherwise free joint, leaving the sum over its stated time intact.
 * A key, a contact, a coupled axis or a previous leg owns its own approach.
 */
export function joinFreeRates(
  { staging, reads, begin, schedule }: ITimed,
  below: IAutoMovieResolvedPieces,
  laid: IAutoMovieResolvedPieces,
): IAutoMovieResolvedPieces["coordinates"] {
  const { body, coordinates } = laid;
  const { rig } = staging.bodies[body]!;
  if (begin !== 0 || rig.couplings.length) return coordinates;
  let joined: (IAutoMovieStagedCurve | null)[] | undefined;
  for (const [index, curve] of coordinates.entries()) {
    if (!curve || curve.repeats || curve.times.length < 3 || below.coordinates[index] !== null)
      continue;
    const axis = rig.coordinates[index]!;
    if ((axis.motion !== "turn" && axis.motion !== "slide") || axis.by !== null ||
      rig.coordinates.some((other) => other.by?.coordinate === index)) continue;
    const names = reads.bodies[body]!.coordinates[index]!;
    if (!names.length || !names.every((number) => {
      const { statement } = staging.statements[number]!;
      return statement.type === "addition" && statement.law.type === "wave" &&
        !statement.follows && statement.ramp === 0;
    })) continue;
    const { speed, acceleration } = statedRates(rig, index);
    // Without a limit no time is too short, so nothing tells how long the bridge has to be.
    if (!acceleration || acceleration === Infinity) continue;
    const tolerance = staging.staging.tolerance;
    const room = (axis.unit === "deg" ? tolerance.angle : tolerance.distance) * (1 - ADDITION_SHARE);
    const { times, coefficients } = curve;
    const last = times.length - 1;
    const edge = (first: boolean) => {
      const knot = first ? 1 : last - 1;
      const second = times[knot]!;
      if (!names.some((number) => {
        const one = staging.statements[number]!;
        return second === schedule.seconds[first ? one.from : one.to];
      })) return null;
      const idle = first ? 0 : 4 * knot;
      const moving = first ? 4 : idle - 4;
      const u = first ? 0 : second - times[knot - 1]!;
      const level = coefficients[idle]!;
      if (coefficients[idle + 1] !== 0 || coefficients[idle + 2] !== 0 || coefficients[idle + 3] !== 0 ||
        AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, moving, u) !== level) return null;
      const rate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, moving, u);
      if (!rate || Math.abs(rate) > (speed ?? Infinity)) return null;
      // A zero-displacement Hermite segment with one tangent v has
      // peak acceleration 4|v|/h and excursion 4|v|h/27. Round outwards.
      const least = 4 * Math.abs(rate) / acceleration;
      const h = least + Number.EPSILON * Math.max(Math.abs(second), least);
      const at = first ? second - h : second + h;
      const duration = Math.abs(second - at);
      if (duration < least || at <= times[0]! || at >= times[last]!) return null;
      const change = (first ? -1 : 1) * 4 * rate * duration / 27;
      if (Math.abs(change) > room || level + change < axis.least || level + change > axis.most)
        return null;
      const bridge = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(bridge, 0, duration, level, first ? 0 : rate, level, first ? rate : 0);
      return { at, bridge };
    };
    const start = edge(true);
    const end = edge(false);
    if (!start && !end) continue;
    const out = new Float64Array(coefficients.length + (start ? 4 : 0) + (end ? 4 : 0));
    const knots = Array.from(times);
    out.set(coefficients, start ? 4 : 0);
    if (start) {
      knots.splice(1, 0, start.at);
      out[0] = coefficients[0]!;
      out.set(start.bridge, 4);
    }
    if (end) {
      knots.splice(knots.length - 1, 0, end.at);
      out.set(end.bridge, out.length - 8);
      out[out.length - 4] = coefficients.at(-4)!;
    }
    (joined ??= [...coordinates])[index] = { ...curve, times: Float64Array.from(knots), coefficients: out };
  }
  return joined ?? coordinates;
}
