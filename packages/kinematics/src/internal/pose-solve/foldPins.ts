import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { sweepScene } from "../statement-measuring/sweepScene";
import { AT_LIMIT } from "./AT_LIMIT";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { SETTLED } from "./SETTLED";
import { SMALL } from "./SMALL";
import { factorRows } from "./factorRows";
import { holdTarget } from "./holdTarget";
import { movePose } from "./movePose";
import { readState } from "./readState";

/**
 * Once the pins close, vary the remaining joints without solving again for
 * each two-bar chain. Each trial closes the pins by geometry and is judged
 * by the original rows. Only a single admissible bend is a function of the
 * outer pose. A straight chain, limit, shared joint or competing wish must
 * stay in the full solve. The full state also supplies the rates and loads.
 *
 * @reference [Lee and Shin, 1999](https://perso.liris.cnrs.fr/alexandre.meyer/teaching/master_charanim/papers_pdf/Motion_Editing_sig99.pdf)
 */
export function foldPins(
  problem: IPoseProblem,
  start: IPoseState,
  limit: number,
) {
  const { freedoms, bodies, props } = problem;
  if (
    limit > 0 &&
    freedoms.length === 2 &&
    start.misses.some(({ most }) => most > SETTLED)
  )
    return straightPin(problem, start);
  if (limit < 1 || props.solids || problem.ties.length || problem.masses.length ||
    problem.bends.length || problem.joints.length || problem.posture || problem.additions.length ||
    !problem.statements.length || start.misses.some(({ most }) => most > SETTLED) ||
    start.box.lines.length || start.findings.length) return null;
  const pins: IPin[] = [];
  const taken = new Set<number>();
  for (const statement of problem.statements) {
    const asks = problem.ground.asks.get(statement);
    const ask = asks?.[0];
    if (asks?.length !== 1 || ask?.type !== "hold" || ask.surfaces ||
      ask.a.type !== "fixed" ||
      ask.b.type !== "fixed" || ask.b.link <= 0) return null;
    const anchor = ask.a;
    if (bodies.some((own) => own.body === anchor.body)) return null;
    const frame = ask.b;
    const body = bodies.find((own) => own.body === frame.body);
    if (
      !body ||
      body.rig.couplings.length ||
      body.rig.coordinates.some((one) => one.by)
    )
      return null;
    const lower = body.rig.links[frame.link]!;
    const upper = body.rig.links[lower.parent];
    if (!upper || upper.count !== 1 || lower.count !== 1) return null;
    const a = body.columns[upper.first]!;
    const b = body.columns[lower.first]!;
    if (a < 0 || b < 0 || freedoms[a]!.kind !== "turn" || freedoms[b]!.kind !== "turn" ||
      taken.has(a) || taken.has(b)) return null;
    const target = holdTarget(start.scene, ask, "b");
    if (!target || target.rotation !== null) return null;
    taken.add(a);
    taken.add(b);
    pins.push({ statement, body, frame, target: target.position, a, b });
  }
  // An upstream joint of one pin cannot itself be eliminated by another.
  for (const { body, frame } of pins) {
    const { links } = body.rig;
    for (
      let i = links[links[frame.link]!.parent]!.parent;
      i > 0;
      i = links[i]!.parent
    ) {
      const { first, count } = links[i]!;
      for (let j = first; j < first + count; ++j)
        if (
        taken.has(body.columns[j]!)
      )
        return null;
    }
  }
  const outer = freedoms.flatMap((_, i) => taken.has(i) ? [] : [i]);
  // The reduced matrix is dense. Do not replace a smaller row solve by a larger one.
  if (
    outer.length >
    3 * pins.length + (bodies.some(({ root }) => root) ? 6 : 0)
  )
    return null;
  let state = start;
  let rounds = 0;
  const abandon = () => rounds ? { state: null, rounds } : null;
  while (rounds < limit) {
    problem.work?.debit("operations");
    const rows = state.rows.flat().filter((row) => !row.implied);
    if (rows.length !== 3 * pins.length || rows.some((row) =>
      row.lower !== row.upper || (row.part !== "x" && row.part !== "y" && row.part !== "z"))) return abandon();
    const directions = outer.map((index) => {
      const axis = new Float64Array(freedoms.length);
      axis[index] = 1;
      return axis;
    });
    const normals: Float64Array[] = [];
    for (const pin of pins) {
      const own = rows.filter((row) => row.statement === pin.statement);
      if (
        own.length !== 3 ||
        !differentiate(own, pin, directions, outer, normals)
      )
        return abandon();
    }
    const { weights, offsets } = state.ease;
    const inner = (x: Float64Array, y: Float64Array) =>
      x.reduce((s, value, i) => s + value * weights[i]! * y[i]!, 0);
    const matrix = Float64Array.from(
      directions.flatMap((x) => directions.map((y) => inner(x, y))),
    );
    const factor = factorRows(matrix, outer.length, undefined, problem.work);
    if (factor.repeats.includes(1)) return abandon();
    const delta = factor.solve(
      Float64Array.from(directions, (axis) => -inner(axis, offsets)),
    );
    if (normals.length) {
      // The third component of a pin keeps the moving base in the plane
      // of the two turns. Project in the metric of the reduced cost.
      const dot = (x: Float64Array, y: Float64Array) => x.reduce(
        (s, v, j) => s + v * y[j]!,
        0,
      );
      const pulls = normals.map((normal) => factor.solve(normal));
      const gram = Float64Array.from(
        normals.flatMap((normal) => pulls.map((pull) => dot(normal, pull))),
      );
      const loads = factorRows(gram, normals.length, undefined, problem.work).solve(
        Float64Array.from(normals, (normal) => dot(normal, delta)),
      );
      for (const [i, pull] of pulls.entries())
        for (let j = 0; j < delta.length; ++j)
          delta[j] = delta[j]! - loads[i]! * pull[j]!;
      if (normals.some((normal) => Math.abs(dot(normal, delta)) > SETTLED))
        return abandon();
    }
    const step = new Float64Array(freedoms.length);
    for (const [j, index] of outer.entries()) step[index] = delta[j]!;
    const shifted = outer.length
      ? movePose(problem, state.pose, step)
      : state.pose;
    const scene = shifted === state.pose
      ? state.scene
      : sweepScene(problem.ground, shifted, []);
    for (const pin of pins)
      if (!close(pin, scene, state, step)) return abandon();
    if (step.some((value, i) => value <= state.box.least[i]! + AT_LIMIT * freedoms[i]!.width ||
      value >= state.box.most[i]! - AT_LIMIT * freedoms[i]!.width || Math.abs(value) > freedoms[i]!.step)) return abandon();
    if (step.every((value, i) => Math.abs(value) <= SMALL * freedoms[i]!.width))
      return { state, rounds };
    const next = readState(
      problem,
      movePose(problem, state.pose, step),
      undefined,
      true,
    );
    ++rounds;
    if (next.findings.length || next.misses.some(({ most }) => most > SETTLED) ||
      next.ease.cost >= state.ease.cost) return { state: null, rounds };
    state = next;
  }
  return { state: null, rounds };
}

interface IPin {
  readonly statement: number;
  readonly body: IPoseProblem.IBody;
  readonly frame: IAutoMovieResolvedFrameFixed;
  readonly target: IAutoMovieVector3;
  readonly a: number;
  readonly b: number;
}

/** Solve Fq D = -Fu on the two independent directions of a planar pin. */
function differentiate(
  rows: readonly IPoseRow[], { a, b }: IPin, directions: readonly Float64Array[], columns: readonly number[], normals: Float64Array[],
): boolean {
  const x = rows[0]!.change;
  const y = rows[1]!.change;
  const z = rows[2]!.change;
  const dot = (i: number, j: number) => x[i]! * x[j]! +
    y[i]! * y[j]! +
    z[i]! * z[j]!;
  const aa = dot(a, a);
  const ab = dot(a, b);
  const bb = dot(b, b);
  const det = aa * bb - ab * ab;
  if (det <= Number.EPSILON * aa * bb) return false;
  const normal = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.cross({ x: x[a]!, y: y[a]!, z: z[a]! }, { x: x[b]!, y: y[b]!, z: z[b]! }),
  );
  const across = Float64Array.from(
    columns,
    (i) => normal.x * x[i]! + normal.y * y[i]! + normal.z * z[i]!,
  );
  if (across.some((entry) => Math.abs(entry) > SETTLED)) normals.push(across);
  for (const [j, axis] of directions.entries()) {
    const outer = columns[j]!;
    const u = dot(a, outer);
    const v = dot(b, outer);
    axis[a] = (ab * v - bb * u) / det;
    axis[b] = (ab * u - aa * v) / det;
  }
  return true;
}

/**
 * At either extreme of reach the two projected bars are collinear.
 * The nearest point lies on the target ray if both turns admit it.
 * Only a single position with a proven miss may return a residual.
 */
function straightPin(problem: IPoseProblem, start: IPoseState) {
  const { freedoms, bodies, props } = problem;
  if (freedoms.length !== 2 || bodies.length !== 1 || bodies[0]!.root ||
    freedoms.some(({ kind }) => kind !== "turn") ||
    props.solids || props.reach || problem.joints.length || problem.bends.length ||
    problem.masses.length || problem.ties.length || problem.posture ||
    start.box.lines.length || start.findings.length) return null;
  const body = bodies[0]!;
  if (
    body.rig.couplings.length ||
    body.rig.coordinates.some(({ by }) => by !== null)
  )
    return null;
  const rank = start.rows.findIndex((own) => own.length > 0);
  const rows = start.rows[rank]?.filter(({ implied }) => !implied);
  const row = rows?.[0];
  const ask = row?.ask;
  const beyond: boolean = problem.beyond !== undefined;
  if (beyond && (problem.statements.length !== 1 || problem.additions.length ||
    problem.speeds.length || rows?.length !== 3 || !row || !problem.beyond?.has(row.statement))) return null;
  if (!row || !rows || rows.length < 2 || rows.length > 3 ||
    ask?.type !== "hold" || ask.surfaces || ask.a.type !== "fixed" || ask.a.body !== -1 ||
    ask.b.type !== "fixed" || ask.b.body !== body.body || ask.b.link <= 0 ||
    rows.some((one) => one.ask !== ask || one.lower !== one.upper ||
      one.tolerance !== row.tolerance || one.weight !== row.weight ||
      (one.part !== "x" && one.part !== "y" && one.part !== "z"))) return null;
  const frame = ask.b;
  const lower = body.rig.links[frame.link]!;
  const upper = body.rig.links[lower.parent];
  if (!upper || upper.count !== 1 || lower.count !== 1) return null;
  const a = body.columns[upper.first]!;
  const b = body.columns[lower.first]!;
  if (a < 0 || b < 0) return null;
  const target = holdTarget(start.scene, ask, "b");
  if (!target || target.rotation) return null;
  const missing = (["x", "y", "z"] as const).find(
    (axis) => !rows.some(({ part }) => part === axis),
  );
  const normal = missing
    ? AutoMovieGeometryQuaternion.rotateVector(ask.a.transform.rotation, {
        x: 0,
        y: 0,
        z: 0,
        [missing]: 1,
      })
    : null;
  const pin: IPin = {
    body,
    frame,
    a,
    b,
    target: target.position,
    statement: row.statement,
  };
  const step = new Float64Array(2);
  if (!close(pin, start.scene, start, step, { normal, tolerance: row.tolerance, beyond }) ||
    !step.every((value, i) => start.box.least[i]! <= value && value <= start.box.most[i]!)) return null;
  const end = readState(
    problem,
    movePose(problem, start.pose, step),
    undefined,
    true,
  );
  const state = end.findings.length === 0 && (beyond || end.misses[rank]!.most <= 1)
    ? end
    : null;
  return { state, rounds: 1 };
}

/** Choose the one allowed triangle and rotate the first bar to its target. */
function close(
  { body, frame, a, b, target }: IPin,
  scene: IPoseState["scene"],
  { box }: IPoseState,
  step: Float64Array,
  extension?: { readonly normal: IAutoMovieVector3 | null; readonly tolerance: number; readonly beyond: boolean },
): boolean {
  const frames = scene.placing.links[body.body]?.frames;
  if (!frames) return false;
  const { rig } = body;
  const lower = rig.links[frame.link]!;
  const upper = rig.links[lower.parent]!;
  const axis = (link: number) => {
    const { motion } = rig.rig.joints![rig.links[link]!.joint]!;
    return motion.type === "axes"
      ? AutoMovieGeometryQuaternion.rotateVector(
          frameOfLink(frames, link).rotation,
          motion.axes[0]!.direction,
        )
      : null;
  };
  const first = axis(lower.parent);
  const second = axis(frame.link);
  if (
    !first ||
    !second ||
    AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(first, second)) > 1e-12 ||
    upper.parent < 0
  )
    return false;
  const base = frameOfLink(frames, lower.parent).position;
  const end = frameOfLink(frames, frame.link);
  const inPlane = (v: IAutoMovieVector3) => AutoMovieGeometryVector3.subtract(
    v,
    AutoMovieGeometryVector3.scale(second, AutoMovieGeometryVector3.dot(v, second)),
  );
  const u = inPlane(AutoMovieGeometryVector3.subtract(end.position, base));
  const v = inPlane(AutoMovieGeometryQuaternion.rotateVector(end.rotation, frame.transform.position));
  const desired = inPlane(AutoMovieGeometryVector3.subtract(target, base));
  const firstLength = AutoMovieGeometryVector3.length(u);
  const secondLength = AutoMovieGeometryVector3.length(v);
  const product = firstLength * secondLength;
  if (product === 0) return false;
  let angle: number;
  if (extension) {
    if (extension.normal && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(second, extension.normal)) > 1e-12)
      return false;
    const reach = firstLength + secondLength;
    const radius = AutoMovieGeometryVector3.length(desired);
    const rounding = 32 * Number.EPSILON * reach;
    if (extension.beyond && radius > 0 && radius < Math.abs(firstLength - secondLength) - rounding)
      angle = Math.PI;
    else if (radius > reach + rounding && (extension.beyond || radius <= reach + extension.tolerance))
      angle = 0;
    else return false;
  } else {
    const cosine = (AutoMovieGeometryVector3.dot(desired, desired) -
      AutoMovieGeometryVector3.dot(u, u) -
      AutoMovieGeometryVector3.dot(v, v)) /
      (2 *
      product);
    if (Math.abs(cosine) >= 1) return false;
    angle = AutoMovieGeometryMath.acos(cosine);
  }
  const current = AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.dot(second, AutoMovieGeometryVector3.cross(u, v)), AutoMovieGeometryVector3.dot(u, v));
  const period = 2 * Math.PI;
  if (
    box.most[b]! - box.least[b]! >= period ||
    box.most[a]! - box.least[a]! >= period
  )
    return false;
  let bend: number | undefined;
  for (
    const candidate of
    extension ? [angle - current] : [angle - current, -angle - current]
  ) {
    const turn = candidate +
      period * Math.ceil((box.least[b]! - candidate) / period);
    if (turn > box.most[b]!) continue;
    if (bend !== undefined) return false;
    bend = turn;
  }
  if (bend === undefined) return false;
  const folded = AutoMovieGeometryVector3.add(
    u,
    AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(second, bend)), v),
  );
  const turn = AutoMovieGeometryMath.atan2(
    AutoMovieGeometryVector3.dot(first, AutoMovieGeometryVector3.cross(folded, desired)),
    AutoMovieGeometryVector3.dot(folded, desired),
  );
  step[a] = turn + period * Math.ceil((box.least[a]! - turn) / period);
  step[b] = bend;
  return true;
}
