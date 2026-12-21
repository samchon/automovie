import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSimulationError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalTargetStep,
} from "@automovie/interface";

import { solvePhysicalTargetStep } from "../physical-joint-targets/solvePhysicalTargetStep";
import { PHYSICAL_TARGET_LIMITS } from "../physical-simulation/PHYSICAL_TARGET_LIMITS";
import { refusePhysicalSimulation } from "../physical-simulation/refusePhysicalSimulation";

import type { IPhysicalTargetForestInput } from "./IPhysicalTargetForestInput";
import type { IPhysicalTargetForestResult } from "./IPhysicalTargetForestResult";
import type { ISolvePhysicalTargetForestCoordinate } from "./ISolvePhysicalTargetForestCoordinate";
import { prepareSolvePhysicalTargetForestBuild } from "./prepareSolvePhysicalTargetForestBuild";
import { subtreeSolvePhysicalTargetForest } from "./subtreeSolvePhysicalTargetForest";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;

/**
 * Prepare the fit of metre residuals across one or more fixed-root articulation
 * trees. The caller supplies admitted topology and globally unique joint and
 * bone names. Coordinates are bounded joint radians. The projected poses keep
 * each pivot.
 * @returns The fit of one moment's targets, given its residual and
 * linearization.
 */
export function prepareSolvePhysicalTargetForest(
  fixed: Pick<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
): (
  moment: Omit<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
) => IAutoMovieResult<IPhysicalTargetForestResult, IAutoMoviePhysicalSimulationError, IPhysicalTargetForestResult | null> {
  const selected = new Set(fixed.bones);
  const declared = new Set(fixed.segments.map(({ bone }) => bone));
  if (!selected.size || fixed.bones.some((bone) => !declared.has(bone)))
    return () => refusePhysicalSimulation({
      kind: "target", path: "$input.bones", value: fixed.bones,
      expected: "one or more declared segments",
      reason: "The articulation solve cannot address the requested segments.",
      fix: "Select only declared segments with physical targets.",
    });
  const joints: IAutoMoviePhysicalJoint[] = [];
  const children = new Map<string, string[]>();
  for (const joint of fixed.joints) {
    const { parent, child } = joint;
    const row = children.get(parent);
    if (row) row.push(child);
    else children.set(parent, [child]);
    if (selected.has(child)) joints.push(joint);
  }
  const coordinates: ISolvePhysicalTargetForestCoordinate[] = [];
  for (const [at, joint] of joints.entries())
    for (const axis of joint.axes)
      if (axis.maximum > axis.minimum) coordinates.push({ at, joint, axis });
  if (coordinates.length > PHYSICAL_TARGET_LIMITS.coordinates)
    return () => refusePhysicalSimulation({
      kind: "budget", path: "$input.bones", value: coordinates.length,
      expected: `at most ${PHYSICAL_TARGET_LIMITS.coordinates} free coordinates`,
      reason: "The selected articulation exceeds the coordinate budget.",
      fix: "Reduce the number of adjustable segments or lock more joint coordinates.",
    });
  // The bones each joint carries and its coordinates' places, in the joints'
  // order.
  const descendants: string[][] = [];
  for (const joint of joints) {
    const subtree = subtreeSolvePhysicalTargetForest(children, joint.child);
    if (subtree === null)
      return () => refusePhysicalSimulation({
        kind: "body", path: "$input.profile.joints", value: joint.id,
        expected: "one acyclic articulation tree below each selected joint",
        reason: "The articulated target solve found a repeated segment in its descendant tree.",
        fix: "Give every segment a single parent and remove cycles.",
      });
    descendants.push(subtree);
  }
  const places: number[][] = joints.map((): number[] => []);
  for (const [index, { at }] of coordinates.entries()) places[at]!.push(index);
  for (const [index, joint] of joints.entries()) {
    selected.add(joint.parent);
    for (const bone of descendants[index]!) selected.add(bone);
  }
  const required = [...selected];
  const build: (
    input: Omit<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
    parameters: readonly number[],
    base?: Readonly<Record<string, IAutoMovieRigidTransform>>,
    previous?: readonly number[],
  ) => Record<string, IAutoMovieRigidTransform> = prepareSolvePhysicalTargetForestBuild(
    joints,
    coordinates,
    places,
    descendants,
  );
  return (
    input: Omit<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
  ): IAutoMovieResult<IPhysicalTargetForestResult, IAutoMoviePhysicalSimulationError, IPhysicalTargetForestResult | null> => {
    if (!Number.isInteger(input.iterations) || input.iterations < 1 || input.iterations > 64)
      return invalid("settings", "iterations", input.iterations, "1–64 bounded updates");
    if (input.tolerance <= 0)
      return invalid("settings", "tolerance", input.tolerance, "a positive residual tolerance");
    const absent = required.find(
      (bone) => !Object.hasOwn(input.targets, bone),
    );
    if (absent !== undefined)
      return invalid("target", "targets", absent, "authored poses for the moving articulation and its parents");
    let values: number[] = [];
    for (const [at, joint] of joints.entries()) {
      if (!places[at]!.length) continue;
      const relative = multiply(
        inverse(multiply(input.targets[joint.parent]!.rotation, joint.parentFrame.rotation)),
        multiply(input.targets[joint.child]!.rotation, joint.childFrame.rotation),
      );
      for (const index of places[at]!) {
        const { axis } = coordinates[index]!;
        const angle = 2 * Math.atan2(relative[axis.axis] * (relative.w < 0 ? -1 : 1), Math.abs(relative.w));
        values.push(Math.max(axis.minimum, Math.min(axis.maximum, angle)));
      }
    }
    let targets: Record<string, IAutoMovieRigidTransform> = build(
      input,
      values,
    );
    let errors: number[] = input.measure(targets);
    if (errors.length === 0 || errors.length > PHYSICAL_TARGET_LIMITS.rows)
      return invalid("budget", "measure", errors.length,
        `1–${PHYSICAL_TARGET_LIMITS.rows} residual rows`);
    let norm = Math.hypot(...errors);
    // Own residual norm can overflow binary64 on extreme residuals.
    if (norm === Infinity)
      return invalid("target", "measure", errors, "a representable metre residual norm");
    let iterations: number = 0;
    while (iterations < input.iterations && norm > input.tolerance && coordinates.length) {
      iterations++;
      const linear = input.linearize?.(targets);
      const model = linear ?? input.measure;
      const baseline: number[] = linear ? linear(targets) : errors;
      if (linear && baseline.length !== errors.length)
        return invalid("target", "linearize", baseline,
          `exactly ${errors.length} linearized rows`, acceptedState(iterations - 1));
      // One-sided columns: a row that is the least of several linear pieces
      // (a contact patch) has a different slope each way. The one-sided step
      // solves with each coordinate's slope on the side it moves to, re-solving
      // while a coordinate changes side, so its model is exact to first order
      // in the orthant the step lands in (the orthant-wise linearization of
      // Andrew and Gao 2007).
      function probe(
        index: number,
        direction: number,
      ): IAutoMovieResult<number[], IAutoMoviePhysicalSimulationError, null> {
        const { at, axis }: (typeof coordinates)[number] = coordinates[index]!;
        const room: number =
        direction > 0
          ? axis.maximum - values[index]!
          : values[index]! - axis.minimum;
        const step: number =
        room >= 1e-4
          ? direction * Math.min(1e-4, room)
          : -direction *
            Math.min(
              1e-4,
              direction > 0
                ? values[index]! - axis.minimum
                : axis.maximum - values[index]!,
            );
        if (step === 0)
          return { success: true, value: errors.map((): number => 0) };
        const shifted: number[] = [...values];
        shifted[index] = shifted[index]! + step;
        const residual: number[] = model(
          build(input, shifted, targets, values),
          descendants[at]!,
        );
        if (residual.length !== errors.length)
          return { ...invalid("target", linear ? "linearize" : "measure", residual.length,
            `exactly ${errors.length} residual rows`), value: null };
        const column: number[] = [];
        for (let row = 0; row < residual.length; ++row) {
          const slope = (residual[row]! - baseline[row]!) / step;
          // Own finite-difference slope division can overflow binary64.
          if (Math.abs(slope) === Infinity)
            return { ...invalid("target", linear ? "linearize" : "measure", residual[row],
              "representable probe slopes"), value: null };
          column.push(slope);
        }
        return { success: true, value: column };
      }
      const forward: number[][] = [];
      for (const index of coordinates.keys()) {
        const sampled = probe(index, 1);
        if (!sampled.success)
          return { ...sampled, value: acceptedState(iterations - 1) };
        forward.push(sampled.value);
      }
      const bounds: IAutoMovieSolvePhysicalTargetStep.IInput["coordinates"] =
      coordinates.map(
        (
          { axis }: (typeof coordinates)[number],
          index: number,
        ): IAutoMovieSolvePhysicalTargetStep.IInput["coordinates"][number] => ({
          value: values[index]!,
          minimum: axis.minimum,
          maximum: axis.maximum,
        }),
      );
      function solve(
        columns: number[][],
      ): ReturnType<typeof solvePhysicalTargetStep> {
        return solvePhysicalTargetStep({
          columns,
          errors,
          coordinates: bounds,
          damping: 0.001,
        });
      }
      // The ordinary step reads every slope forward; when no backtrack of it
      // lowers the measured residual, the one-sided step is tried.
      const plain = solve(forward);
      if (!plain.success)
        return { ...plain, value: acceptedState(iterations - 1) };
      const ordinary: number[] = plain.value;
      function oneSided(): ReturnType<typeof solvePhysicalTargetStep> {
        const sides: number[] = coordinates.map((): number => 1);
        const backward: (number[] | undefined)[] = coordinates.map(
          (): undefined => undefined,
        );
        let delta: number[] = ordinary;
        for (let round: number = 0; round < coordinates.length; round++) {
          let changed: boolean = false;
          for (let index: number = 0; index < coordinates.length; index++) {
            const side: number = delta[index]! < 0 ? -1 : 1;
            if (side === sides[index]) continue;
            sides[index] = side;
            if (side < 0 && backward[index] === undefined) {
              const sampled = probe(index, -1);
              if (!sampled.success) return sampled;
              backward[index] = sampled.value;
            }
            changed = true;
          }
          if (!changed) break;
          const update = solve(
            coordinates.map(
              (_: (typeof coordinates)[number], index: number): number[] =>
                sides[index]! < 0 ? backward[index]! : forward[index]!,
            ),
          );
          if (!update.success) return update;
          delta = update.value;
        }
      // A coordinate still on the other side than its slope is held, so the
      // step stays inside the orthant its model describes.
        return {
          success: true,
          value: delta.map((value: number, index: number): number =>
            (value < 0 ? -1 : 1) === sides[index] ? value : 0,
          ),
        };
      }
      let accepted: boolean = false;
      const before: number = norm;
      for (const direction of [() => plain, oneSided]) {
        const update = direction();
        if (!update.success)
          return { ...update, value: acceptedState(iterations - 1) };
        const delta: number[] = update.value;
        const scale: number = Math.min(
          1,
          0.25 / Math.max(1e-30, Math.hypot(...delta)),
        );
        for (let backtrack: number = 0; backtrack < 8; backtrack++) {
          const candidate: number[] = values.map(
            (value: number, index: number): number =>
              Math.max(
                coordinates[index]!.axis.minimum,
                Math.min(
                  coordinates[index]!.axis.maximum,
                  value + delta[index]! * scale * powBinary64(2, -backtrack),
                ),
              ),
          );
          const poses: Record<string, IAutoMovieRigidTransform> = build(
            input,
            candidate,
            targets,
            values,
          );
          const residual: number[] = input.measure(poses);
          if (residual.length !== errors.length)
            return invalid("target", "measure", residual.length,
              `exactly ${errors.length} residual rows`, acceptedState(iterations - 1));
          const next = Math.hypot(...residual);
          // Own residual norm can overflow binary64 on extreme residuals.
          if (next === Infinity)
            return invalid("target", "measure", residual, "a representable metre residual norm", acceptedState(iterations - 1));
          if (next >= before) continue;
          norm = next;
          values = candidate;
          targets = poses;
          errors = residual;
          accepted = true;
          break;
        }
        if (accepted) break;
      }
      if (!accepted || before - norm <= 64 * Number.EPSILON * Math.max(1, before)) break;
    }
    return { success: true, value: acceptedState(iterations) };

    function acceptedState(completed: number): IPhysicalTargetForestResult {
      return {
        targets,
        residual: norm,
        iterations: completed,
      };
    }

    function invalid(
      kind: IAutoMoviePhysicalSimulationError["kind"],
      field: string,
      value: unknown,
      expected: string,
      accepted: IPhysicalTargetForestResult | null = null,
    ): IAutoMovieResult.IFailure<IPhysicalTargetForestResult | null, IAutoMoviePhysicalSimulationError> {
      return {
        ...refusePhysicalSimulation({
          kind, path: `$input.${field}`, value, expected,
          reason: `The articulated target solver cannot apply its ${field} input.`,
          fix: `Supply ${expected} consistently throughout the fitting step.`,
        }),
        value: accepted,
      };
    }
  };
}
