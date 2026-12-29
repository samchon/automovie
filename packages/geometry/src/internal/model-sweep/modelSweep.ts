import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelSweepRequest,
  IAutoMovieModelSweepSample,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { admitModelSolid } from "../model-runtime/admitModelSolid";
import type { modelState } from "../model-runtime/modelState";
import type { poseModel } from "../model-runtime/poseModel";
import { posedPartSolids } from "../model-runtime/posedPartSolids";
import type { prepareModelCores } from "../model-runtime/prepareModelCores";
import { compose } from "../rigid-transforms/transform/compose";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { ISweepPair } from "./ISweepPair";
import type { ISweepRoot } from "./ISweepRoot";
import { advanceSweep } from "./advanceSweep";
import { compareSweepRoots } from "./compareSweepRoots";
import { prepareBoxSweep } from "./prepareBoxSweep";
import { sweepEnclosure } from "./sweepEnclosure";
import { sweepFraction } from "./sweepFraction";
import { sweepPieces } from "./sweepPieces";
import { sweepSeparated } from "./sweepSeparated";

/**
 * Find the first contact on the way between two states. Boxes that one hinge or slide
 * carries are solved exactly. Every other solid, chain of joints and bent transmission,
 * and each pair whose exact roots cannot be told apart, is advanced by its gap.
 *
 * An end past its stop is told and swept as asked. An obstacle that cannot be read and a
 * moving part without a collider are told and left out.
 */
export function modelSweep(
  record: IModelRecord, cores: ReturnType<typeof prepareModelCores>, request: IAutoMovieModelSweepRequest,
  state: ReturnType<typeof modelState>, pose: ReturnType<typeof poseModel>, issues: ModelIssues,
): IAutoMovieModelSweepSample {
  type State = IAutoMovieModelReader.IState;
  type Sweep = ReturnType<typeof prepareBoxSweep>;
  const producer: string = "model.sweep";
  const start: State = resolve("start");
  const end: State = resolve("end");
  /** The box around each readable obstacle, with its place in the request. */
  const obstacles: (readonly [number, IAutoMoviePhysicalShapeBox])[] = [];
  /** What an advanced pair is measured against, by the place in the request. */
  const solids: (IAutoMoviePhysicalShape | null)[] = [];
  for (const [i, obstacle] of request.obstacles.entries()) {
    const read = issues.attempt(producer, ["obstacles", i], () => {
      const solid: IAutoMoviePhysicalShape = admitModelSolid(obstacle);
      return { box: sweepEnclosure(solid), solid };
    });
    if (read) obstacles.push([i, read.box]);
    solids.push(read?.solid ?? null);
  }
  const clear: IAutoMovieModelSweepSample = {
    type: "sweep",
    phase: null,
    part: null,
  };
  if (!obstacles.length) return clear;

  const moments = sweepPieces(record, start, end, state);
  // A table that bends inside the way, and a drive that is no straight line, leave no
  // coordinate affine from one end to the other.
  const bent: boolean = moments.length > 2 ||
    Object.keys(record.drives ?? {}).some((id) => start[id]?.[0] !== end[id]?.[0]);
  const fixed: Record<string, readonly number[]> = Object.create(null);
  /** The one joint that carries each link, or null for a link that several joints or axes move. */
  const carriers: Map<string, string | null> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const driven: IAutoMovieModelProducts.IJoint[] = [];
  const held: Set<string> = new Set();
  let moves: boolean = false;
  for (const joint of record.joints) {
    const { id, parent, rest } = joint;
    const carrier: string | null | undefined = parent === null
      ? undefined
      : carriers.get(parent);
    const row: readonly number[] = start[id]!;
    const changed: boolean = moments.some((moment) =>
      moment.state[id]!.some((value, i) => value !== row[i]),
    );
    moves ||= changed;
    if (changed) {
      const single: boolean = !bent &&
        carrier === undefined &&
        joint.axes.length === 1;
      carriers.set(id, single ? id : null);
      if (single) driven.push(joint);
    } else if (carrier !== undefined) carriers.set(id, carrier);
    const home: readonly number[] = joint.axes.map((axis) => axis.home ?? 0);
    fixed[id] = changed ? home : row;
    if (
      (parent !== null &&
      held.has(parent)) ||
      (!changed &&
      row.some((value, i) => value !== home[i]))
    )
      held.add(id);
    frames.set(id, parent === null ? rest : compose(frames.get(parent)!, rest));
  }
  if (!moves) return clear;
  // Remove just the variable coordinates. A fixed descendant then rides
  // its ancestor rigidly and a stationary support has no carrier at all.
  const base: ReturnType<typeof pose> = pose(fixed);
  const sweeps: Map<string, Sweep> = new Map();
  for (const { id, axes } of driven) {
    if (held.has(id)) frames.set(id, base.joint(id));
    const frame: IAutoMovieTransform = frames.get(id)!;
    const axis: IAutoMovieModelProducts.IAxis = axes[0]!;
    // The frame stands at rest, so the travel counts from there.
    const home: number = axis.home ?? 0;
    const a: number = start[id]![0]! - home;
    const b: number = end[id]![0]! - home;
    const travel: number = Math.max(Math.abs(a), Math.abs(b));
    let exact: Sweep | undefined;
    sweeps.set(id, (moving, obstacle, limit): ISweepRoot | null => {
      if ("kind" in moving && sweepSeparated(moving, obstacle, axis.unit === "deg" ? frame.translation : null,
        axis.direction, travel))
        return null;
      exact ??= prepareBoxSweep(frame, axis, a, b);
      return exact(moving, obstacle, limit);
    });
  }

  let first: ISweepRoot | null = null;
  let winner: number = -1;
  const every: ISweepPair[] = [];
  /** Pairs that need the advance, with the first moment at which their enclosing boxes meet. */
  const pending: [ISweepPair, ISweepRoot | null][] = [];
  for (const [index, part] of record.model.parts.entries()) {
    if (!Object.hasOwn(record.links, part.id)) continue;
    const carrier: string | null | undefined = carriers.get(
      record.links[part.id]!,
    );
    if (carrier === undefined) continue;
    const shapes: readonly IAutoMoviePhysicalShape[] =
      posedPartSolids(
        record,
        index,
        base.part ? base.part(index) : base.parts[index]!,
      );
    if (!shapes.length) {
      issues.tell(
        producer,
        "reference",
        ["parts", index],
        `The moving part ${part.id} has no collider, so nothing is swept for it.`,
        part.id,
      );
      continue;
    }
    const sweep: Sweep | undefined = carrier === null
      ? undefined
      : sweeps.get(carrier);
    for (const [k, shape] of shapes.entries()) {
      const box: IAutoMoviePhysicalShapeBox | undefined = sweep &&
        attempt(() => sweepEnclosure(shape));
      for (const [i, obstacle] of obstacles) {
        const pair: ISweepPair = { part: index, shape: k, obstacle: i };
        every.push(pair);
        const entry: ISweepRoot | null | undefined = sweep && box
          ? attempt(() => sweep(box, obstacle, first))
          : undefined;
        if (entry === null) continue;
        if (
          !entry ||
          shape.kind !== "box" ||
          request.obstacles[i]!.kind !== "box"
        ) {
          pending.push([pair, entry ?? null]);
          continue;
        }
        const order: number | undefined = first
          ? attempt(() => compareSweepRoots(entry, first!))
          : -1;
        // Two exact roots that cannot be told apart are both advanced.
        if (order === undefined) pending.push([pair, null]);
        else if (order < 0) {
          first = entry;
          winner = index;
        }
      }
    }
  }
  const phase: number | null | undefined = first &&
    attempt(() => sweepFraction(first!));
  const exact: { phase: number; part: number } | null = typeof phase === "number"
    ? { phase, part: winner }
    : null;
  // A pair whose boxes meet no earlier than the first exact contact cannot come before it.
  const rest: ISweepPair[] = phase === undefined ? every : pending.filter((
    [pair, entry],
  ) => {
    if (!entry || !first) return true;
    const order: number | undefined = attempt(() => compareSweepRoots(entry, first!));
    return order === undefined || order < 0 || (order === 0 && pair.part < winner);
  }).map(([pair]) => pair);
  const met = rest.length
    ? advanceSweep(
        record,
        cores,
        pose,
        moments,
        rest,
        placeObstacles(rest),
        exact?.phase ?? 1,
      )
    : null;
  if (
    !met ||
    exact && exact.part < met.pair.part && met.phase >= exact.phase - met.slack
  )
    return exact ? { type: "sweep", phase: exact.phase, part: record.model.parts[exact.part]!.id } : clear;
  const part: string = record.model.parts[met.pair.part]!.id;
  if (!met.certain) issues.tell(producer, "uncertain", ["obstacles", met.pair.obstacle],
    `The distance of ${part} to ${request.obstacles[met.pair.obstacle]!.id} cannot be decided at phase ${met.phase}, which is taken as their contact.`,
    part);
  return { type: "sweep", phase: met.phase, part };

  function resolve(key: "start" | "end"): State {
    return state(request[key], (segments, reason, value) =>
      issues.tell(producer, "range", [key, ...segments], reason, value),
    );
  }

  /** Prepare the obstacles that these pairs name. */
  function placeObstacles(
    pairs: readonly ISweepPair[],
  ): readonly (ISeparationCore | null)[] {
    const named: Set<number> = new Set(pairs.map(({ obstacle }) => obstacle));
    return solids.map((solid, i) =>
      solid && named.has(i) ? prepareSeparationCore(solid) : null,
    );
  }

  /** Read an exact answer, or nothing where the arithmetic cannot certify one. */
  function attempt<Value>(read: () => Value): Value | undefined {
    try {
      return read();
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return undefined;
    }
  }
}
