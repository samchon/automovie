import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { sameContent } from "../frame-reading/sameContent";
import type { IPasses } from "../leg-solving/IPasses";
import { boundTranslations } from "../reach/boundTranslations";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { askStatement } from "../statement-measuring/askStatement";

/**
 * Prove that simultaneous scalar ranges or places of a chain cannot all be reached.
 *
 * Compare the distance of the targets in a common rigid frame with the reach of the entire
 * chain, allowing every joint to move. Each of the three axes may miss by its own tolerance.
 * The nearest pose is still solved because a contradiction does not bound its best error.
 */
export function proveTargets(
  { passes, staging: full }: { readonly staging?: IAutoMovieResolvedStaging; readonly passes: Pick<IPasses, "boundReach" | "tell"> },
  asked: AutoMovieKinematicsPoseSolve.IProps,
  second: number = asked.second,
): boolean {
  const { staging, part: { statements } } = asked;
  // narrowPose preserves each address, but omits the original tree and normalizes time.
  const sourceOf = (): IAutoMovieResolvedStaging => full === undefined
    ? staging
    : { ...staging, staging: full.staging };
  if (statements.length < 2) return false;
  const places: IPlace[] = [];
  const limits = new Map<string, { low: IBound; high: IBound }>();
  for (const number of statements) {
    const { statement, frames } = staging.statements[number]!;
    if (statement.type !== "goal") continue;
    if (
      statement.aim.type === "measure" &&
      statement.aim.measure.type === "coordinate"
    ) {
      const findings: StagedFinding[] = [];
      const [one] = askStatement(asked, number, findings);
      if (
        findings.length > 0 ||
        one?.type !== "measure" ||
        one.reader.type !== "coordinate"
      )
        continue;
      const { body, coordinates, shares } = one.reader.use;
      if (
        coordinates.length !== 1 ||
        (shares !== null &&
        (shares.length !== 1 ||
        shares[0] !== 1))
      )
        continue;
      const coordinate = coordinates[0]!;
      const { unit, of, least, most } = staging.bodies[body]!.rig.coordinates[coordinate]!;
      const key = `${body}/${coordinate}`;
      const lower: number = one.asked.least - one.tolerance;
      const upper: number = one.asked.most + one.tolerance;
      const from: number = lower === -Infinity ? lower : AutoMovieGeometryMath.adjacentFloat64(lower, false);
      const to: number = upper === Infinity ? upper : AutoMovieGeometryMath.adjacentFloat64(upper, true);
      const low: IBound = { number, value: from, opposite: to };
      const high: IBound = { number, value: to, opposite: from };
      const bounds = limits.get(key);
      if (bounds === undefined) limits.set(key, { low, high });
      else {
        if (low.value > bounds.low.value) bounds.low = low;
        if (high.value < bounds.high.value) bounds.high = high;
        if (bounds.low.value <= bounds.high.value) continue;
        // The entire interval of positive differences must fit inside one
        // turn. Otherwise a different winding can still meet both goals.
        if (unit === "deg" && most - least >= 360 &&
          bounds.low.opposite - bounds.high.opposite >= 360) continue;
        const names = [bounds.low, bounds.high].map(
          (bound) => staging.statements[bound.number]!.statement.id,
        );
        const reason = `At ${second} s, "${names[0]}" requires at least ${bounds.low.value} ${unit} of ${of} and "${names[1]}" allows at most ${bounds.high.value} ${unit}, including both tolerances.`;
        for (
          const source of
          [bounds.low.number, bounds.high.number].sort((
          a,
          b,
        ) => a - b)
        )
          passes.tell(placeFinding(sourceOf(), source, stagingFinding({
            kind: "conflict", severity: "warning", segments: ["aim"], value: bounds.low.value - bounds.high.value,
            expected: "A common value of the coordinate", reason,
            fix: "Let the ranges overlap or ask for them at different moments.",
          })), second);
        return true;
      }
      continue;
    }
    if (statement.aim.type !== "frame") continue;
    const [inFrame, end] = frames;
    if (
      inFrame?.type !== "fixed" ||
      end?.type !== "fixed" ||
      end.body < 0 ||
      end.link < 0
    )
      continue;
    const findings: StagedFinding[] = [];
    const [hold] = askStatement(asked, number, findings);
    if (findings.length > 0 || hold?.type !== "hold") continue;
    const [x, y, z] = hold.directions;
    if (x?.type !== "range" || y?.type !== "range" || z?.type !== "range" ||
      x.least !== x.most || y.least !== y.most || z.least !== z.most) continue;
    const local = { x: x.least, y: y.least, z: z.least };
    const offset: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(inFrame.transform.rotation, local);
    for (const other of places) {
      if (
        other.end.body !== end.body ||
        other.inFrame.body !== inFrame.body ||
        other.inFrame.link !== inFrame.link
      )
        continue;
      const shared = sameContent(other.inFrame.transform, inFrame.transform);
      const distance: number = shared
        ? AutoMovieGeometryVector3.distance(other.local, local)
        : AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.add(
            AutoMovieGeometryVector3.subtract(inFrame.transform.position, other.inFrame.transform.position),
            AutoMovieGeometryVector3.subtract(offset, other.offset),
          ));
      const slack: number = Math.sqrt(3) *
        (hold.tolerance.distance +
        other.tolerance);
      const { rig } = staging.bodies[end.body]!;
      const reach = passes.boundReach({
        rig,
        from: other.end,
        to: end,
        free: null,
        values: new Float64Array(0),
      });
      if (!reach.success) continue;
      let most = reach.value.most;
      const outside: boolean = distance > most + slack || distance < reach.value.least - slack;
      if (!outside || !separatedFrames(
        other, { inFrame, local, tolerance: hold.tolerance.distance }, reach.value.least, most, shared,
      )) {
        // The swept bound includes the error of every rotation. A single
        // component in shared axes can prove a miss without those rotations.
        if (!shared || distance <= slack) continue;
        const gap = Math.max(
          Math.abs(local.x - other.local.x),
          Math.abs(local.y - other.local.y),
          Math.abs(local.z - other.local.z),
        );
        most = boundTranslations(rig, other.end, end);
        if (gap <= most + slack) continue;
        // Each of the three shared components has only its own tolerance.
        // Certify the component after the wider Euclidean test selects it.
        const allowance: number = AutoMovieGeometryMath.adjacentFloat64(
          other.tolerance + hold.tolerance.distance, true,
        );
        if (AutoMovieGeometryMath.adjacentFloat64(gap, false) <=
          AutoMovieGeometryMath.adjacentFloat64(most + allowance, true)) continue;
      }
      const reason: string = `At ${second} s, "${other.id}" and "${statement.id}" ask for places ${distance} m apart. The chain spans ${reach.value.least} to ${most} m, and the two tolerances together allow at most ${slack} m of difference.`;
      for (const one of [other.number, number])
        passes.tell(placeFinding(sourceOf(), one, stagingFinding({
          kind: "conflict", severity: "warning", segments: ["aim"], value: distance,
          expected: "Two places within reach of the same chain", reason,
          fix: "Bring the two places within the reach of the chain or ask for them at different moments.",
        })), second);
      return true;
    }
    places.push({
      number,
      id: statement.id,
      inFrame,
      end,
      local,
      offset,
      tolerance: hold.tolerance.distance,
    });
  }
  return false;
}

interface IBound {
  readonly number: number;
  readonly value: number;
  readonly opposite: number;
}

interface IPlace {
  readonly number: number;
  readonly id: string;
  readonly inFrame: IAutoMovieResolvedFrameFixed;
  readonly end: IAutoMovieResolvedFrameFixed;
  readonly local: IAutoMovieVector3;
  readonly offset: IAutoMovieVector3;
  readonly tolerance: number;
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
type ITarget = Pick<IPlace, "inFrame" | "local" | "tolerance">;

/**
 * Certify a separation in a common link frame.
 *
 * Subtract their translations before adding either rotated offset. At a
 * remote origin a rounded absolute point can lose an entire link length.
 * The two cross products rotate v as v + 2q.xyz × (q.xyz × v + q.w v).
 */
function separatedFrames(
  a: ITarget, b: ITarget, least: number, most: number, shared: boolean,
): boolean {
  const { pointOutwardInterval: point, addOutwardIntervals: add, multiplyOutwardIntervals: times } = AutoMovieGeometryOutwardIntervalOperations;
  const minus = (one: Range, other: Range): Range => add(one, [-other[1], -other[0]]);
  const axes = ["x", "y", "z"] as const;
  function rotate({ inFrame, local }: ITarget): readonly Range[] {
    const q = inFrame.transform.rotation;
    const cross = (v: readonly Range[], i: number): Range => {
      const j: number = (i + 1) % 3;
      const k: number = (i + 2) % 3;
      return minus(times(point(q[axes[j]!]), v[k]!), times(point(q[axes[k]!]), v[j]!));
    };
    const v: Range[] = axes.map((axis) => point(local[axis]));
    const inner: Range[] = v.map((value, i) => add(cross(v, i), times(point(q.w), value)));
    return v.map((value, i) => add(value, times(point(2), cross(inner, i))));
  }
  try {
    const first: readonly Range[] = shared ? axes.map((axis) => point(a.local[axis])) : rotate(a);
    const last: readonly Range[] = shared ? axes.map((axis) => point(b.local[axis])) : rotate(b);
    let squared: Range = point(0);
    for (const [i, axis] of axes.entries()) {
      const offset: Range = minus(first[i]!, last[i]!);
      const component: Range = shared ? offset : add(offset, minus(
        point(a.inFrame.transform.position[axis]), point(b.inFrame.transform.position[axis]),
      ));
      squared = add(squared, times(component, component));
    }
    const allowance: Range = times(
      add(point(a.tolerance), point(b.tolerance)),
      point(AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(3), true)),
    );
    const inner: Range = minus(point(least), allowance);
    if (inner[0] > 0 && squared[1] < times(inner, inner)[0]) return true;
    if (most === Infinity) return false;
    const outer: Range = add(point(most), allowance);
    return squared[0] > times(outer, outer)[1];
  } catch {
    // The translation or a squared length overflowed the finite enclosure.
    return false;
  }
}
