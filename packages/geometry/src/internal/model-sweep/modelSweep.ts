import type {
  IAutoMovieModelProducts, IAutoMovieModelReader, IAutoMovieModelSweepRequest,
  IAutoMovieModelSweepSample, IAutoMoviePhysicalShape, IAutoMoviePhysicalShapeBox, IAutoMovieTransform,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { admitModelSolid } from "../model-runtime/admitModelSolid";
import type { modelState } from "../model-runtime/modelState";
import type { poseModel } from "../model-runtime/poseModel";
import { posedSolids } from "../model-runtime/posedSolids";
import { compose } from "../rigid-transforms/transform/compose";
import type { ISweepRoot } from "./ISweepRoot";
import { compareSweepRoots } from "./compareSweepRoots";
import { prepareBoxSweep } from "./prepareBoxSweep";
import { sweepEnclosure } from "./sweepEnclosure";
import { sweepFraction } from "./sweepFraction";
import { sweepSeparated } from "./sweepSeparated";

/**
 * Find the first contact on the way between two states. An end past its stop is told
 * and swept as asked, and an obstacle that cannot be read is told and left out. A
 * contact that cannot be certified has no answer.
 */
export function modelSweep(
  record: IModelRecord, request: IAutoMovieModelSweepRequest,
  state: ReturnType<typeof modelState>, pose: ReturnType<typeof poseModel>, issues: ModelIssues,
): IAutoMovieModelSweepSample {
  type State = IAutoMovieModelReader.IState;
  type Sweep = ReturnType<typeof prepareBoxSweep>;
  const producer: string = "model.sweep";
  const start: State = resolve("start");
  const end: State = resolve("end");
  /** The box around each readable obstacle, with its place in the request. */
  const obstacles: (readonly [number, IAutoMoviePhysicalShapeBox])[] = [];
  for (const [i, obstacle] of request.obstacles.entries())
    issues.attempt(producer, ["obstacles", i], () =>
      obstacles.push([i, sweepEnclosure(admitModelSolid(obstacle))]));
  const told: number = issues.errors.length;
  const clear: IAutoMovieModelSweepSample = { type: "sweep", phase: null, part: null };
  if (!obstacles.length) return clear;

  // A table follower may reverse inside a span even with equal endpoints.
  // The resolved endpoints describe the full path only for affine drives.
  for (const { follows, id } of record.model.affordances) {
    if (follows?.type !== "table") continue;
    const a: number = start[follows.id]![0]!;
    const b: number = end[follows.id]![0]!;
    if (a !== b && record.drives && Object.hasOwn(record.drives, id))
      return issues.fail(producer, "uncertain", ["end", follows.id],
        `Cannot certify a nonlinear line drive from the endpoints of ${id}.`, id);
    if (follows.table.some(({ leader }) => leader > Math.min(a, b) && leader < Math.max(a, b)))
      return issues.fail(producer, "uncertain", ["end", follows.id],
        `Split the transmission at the interior knots of ${id}.`, id);
  }

  const fixed: Record<string, readonly number[]> = Object.create(null);
  const carriers: Map<string, string> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const driven: IAutoMovieModelProducts.IJoint[] = [];
  const held: Set<string> = new Set();
  for (const joint of record.joints) {
    const { id, parent, rest } = joint;
    const carrier: string | undefined = parent === null ? undefined : carriers.get(parent);
    const row: readonly number[] = start[id]!;
    const changed: boolean = row.some((value: number, i: number): boolean => value !== end[id]![i]);
    if (changed && (carrier !== undefined || joint.axes.length !== 1))
      return issues.fail(producer, "uncertain", ["end", id],
        "A moving link needs a single fixed axis over the transition.", id);
    if (changed) {
      carriers.set(id, id);
      driven.push(joint);
    } else if (carrier !== undefined) carriers.set(id, carrier);
    fixed[id] = changed ? [0] : row;
    if ((parent !== null && held.has(parent)) || (!changed && row.some(Boolean))) held.add(id);
    frames.set(id, parent === null ? rest : compose(frames.get(parent)!, rest));
  }
  if (!driven.length) return clear;
  // Remove just the variable coordinates. A fixed descendant then rides
  // its ancestor rigidly and a stationary support has no carrier at all.
  const base: ReturnType<typeof pose> = pose(fixed);
  const sweeps: Map<string, Sweep> = new Map();
  for (const { id, parent, axes } of driven) {
    if (held.has(id)) {
      const site = base.affordances.find((a) => a.id === id);
      if (!site || !site.rides || site.rides !== parent)
        return issues.fail(producer, "uncertain", ["start", id], "Missing posed joint frame.", id);
      frames.set(id, site.frame);
    }
    const frame: IAutoMovieTransform = frames.get(id)!;
    const axis: IAutoMovieModelProducts.IAxis = axes[0]!;
    const a: number = start[id]![0]!;
    const b: number = end[id]![0]!;
    const travel: number = Math.max(Math.abs(a), Math.abs(b));
    let exact: Sweep | undefined;
    sweeps.set(id, (moving, obstacle): ISweepRoot | null => {
      if ("kind" in moving && sweepSeparated(moving, obstacle, axis.unit === "deg" ? frame.translation : null,
        axis.direction, travel))
        return null;
      exact ??= prepareBoxSweep(frame, axis, a, b);
      return exact(moving, obstacle);
    });
  }

  let first: ISweepRoot | null = null;
  let winner: string | null = null;
  let winningObstacle: number = -1;
  const pending: [ISweepRoot, number, number][] = [];
  let winningPart: number = -1;
  for (const [index, part] of record.model.parts.entries()) {
    if (!Object.hasOwn(record.links, part.id)) continue;
    const carrier: string | undefined = carriers.get(record.links[part.id]!);
    if (carrier === undefined) continue;
    const shapes: readonly IAutoMoviePhysicalShape[] = base.parts[index] === part
      ? Object.hasOwn(record.solids, part.id) ? record.solids[part.id]! : []
      : posedSolids(record, base.parts, [part.id]);
    if (!shapes.length)
      return issues.fail(producer, "uncertain", ["parts", index], "Missing moving collider.", part.id);
    for (const shape of shapes) {
      const box: IAutoMoviePhysicalShapeBox = sweepEnclosure(shape);
      for (const [i, obstacle] of obstacles) {
        try {
          const entry: ISweepRoot | null = sweeps.get(carrier)!(box, obstacle);
          if (!entry) continue;
          if (shape.kind !== "box" || request.obstacles[i]!.kind !== "box") {
            pending.push([entry, index, i]);
            continue;
          }
          if (!first || compareSweepRoots(entry, first) < 0) {
            first = entry;
            winner = part.id;
            winningObstacle = i;
            winningPart = index;
          }
          if (first.high === 0) break;
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          uncertain(part.id, i, error.message);
        }
      }
    }
    if (first?.high === 0) break;
  }
  for (const [entry, index, i] of pending) {
    const part: string = record.model.parts[index]!.id;
    try {
      const order: number = first ? compareSweepRoots(entry, first) : -1;
      if (order < 0 || (order === 0 && index < winningPart))
        uncertain(part, i, `The enclosing boxes can meet from phase ${entry.low}.`);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      uncertain(part, i, error.message);
    }
  }
  if (issues.errors.length > told) throw issues;
  if (!first || winner === null) return clear;
  try {
    return { type: "sweep", phase: sweepFraction(first), part: winner };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    uncertain(winner, winningObstacle, error.message);
    throw issues;
  }

  function resolve(key: "start" | "end"): State {
    return state(request[key], (segments, reason, value) =>
      issues.tell(producer, "range", [key, ...segments], reason, value));
  }

  function uncertain(part: string, index: number, reason: string): void {
    issues.errors.push(familyFinding(producer, "uncertain", ["obstacles", index], part,
      `Cannot certify ${part} against ${request.obstacles[index]!.id}. ${reason}`,
      "Use box colliders with a single fixed hinge or slide."));
  }
}
