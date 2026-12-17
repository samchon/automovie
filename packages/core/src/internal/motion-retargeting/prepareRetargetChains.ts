import type {
  IAutoMovieResult,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion as Q } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreRigidTransform as R } from "../../math/algebra/AutoMovieCoreRigidTransform";
import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import type { IAutoMovieCoreMotionRetargetChains as Chains } from "../../motion/retarget/IAutoMovieCoreMotionRetargetChains";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { DEFAULT_CONTACT_TOLERANCE } from "./DEFAULT_CONTACT_TOLERANCE";
import { IDENTITY_FRAME } from "./IDENTITY_FRAME";
import type { IRetargetChainSample as Sample } from "./IRetargetChainSample";
import { refusal } from "./refusal";
import { topology } from "./topology";
import { withinPlantSpeed } from "./withinPlantSpeed";
import { worlds } from "./worlds";

export function prepareRetargetChains(
  props: Chains.IProps,
):
  | IAutoMovieResult.ISuccess<Chains.IPrepared, never>
  | IKernelRefusal<Chains.RefusalKind> {
  const sourceParents = topology(props.source);
  const targetParents = topology(props.target);
  for (const [side, parents] of [
    ["source", sourceParents],
    ["target", targetParents],
  ] as const) {
    const bad = parents.indexOf(-2);
    if (bad >= 0)
      return refusal(
        "bones",
        side + "[" + bad + "]",
        "Give unique bone ids with their parents first.",
      );
  }
  const rate = props.rate ?? 60;
  if (
    !props.operations.length ||
    props.duration <= 0 ||
    rate <= 0 ||
    // The sample count can overflow.
    !Number.isFinite(props.duration * rate)
  )
    return refusal(
      "operations",
      "operations",
      "Give operations and a positive, countable sampling interval.",
    );
  const sourceInverse = props.source.map((b) => Q.inverse(b.rest.rotation));
  const targetInverse = props.target.map((b) => Q.inverse(b.rest.rotation));
  const targetRest = props.target.map((b) => b.rest);
  const chains = props.chains.map((chain) => {
    const source = chain.source.map((id) =>
      props.source.findIndex((b) => b.id === id),
    );
    const target = chain.target.map((id) =>
      props.target.findIndex((b) => b.id === id),
    );
    const length = (slots: number[], bones: readonly Chains.IBone[]) =>
      slots
        .slice(1)
        .reduce(
          (sum, i) => sum + (bones[i] ? V.length(bones[i]!.rest.position) : 0),
          0,
        );
    return {
      chain,
      source,
      target,
      sourceLength: length(source, props.source),
      targetLength: length(target, props.target),
    };
  });
  for (const [i, c] of chains.entries()) {
    const valid = (slots: number[], parents: number[]) =>
      slots.length > 0 &&
      slots.every(
        (slot, k) => slot >= 0 && (!k || parents[slot] === slots[k - 1]),
      );
    if (
      !valid(c.source, sourceParents) ||
      !valid(c.target, targetParents) ||
      chains.findIndex((other) => other.chain.name === c.chain.name) !== i
    )
      return refusal(
        "chains",
        "chains[" + i + "]",
        "Give unique chain names and contiguous root-to-tip bones.",
      );
  }
  for (const [index, op] of props.operations.entries()) {
    const axis: string = `operations[${index}]`;
    if (op.type === "plant") {
      if (!(Number.isFinite(op.speed) && op.speed >= 0))
        return refusal("operations", axis + ".speed", "Give a finite nonnegative speed.");
      if (op.ground !== undefined && !Number.isFinite(op.ground))
        return refusal("operations", axis + ".ground", "Give a finite target ground height.");
      if (op.sourceGround !== undefined && !Number.isFinite(op.sourceGround))
        return refusal("operations", axis + ".sourceGround", "Give a finite source ground height.");
      if (
        op.tolerance !== undefined &&
        !(Number.isFinite(op.tolerance) &&
        op.tolerance >= 0)
      )
        return refusal("operations", axis + ".tolerance", "Give a finite nonnegative height tolerance.");
    }
    if (op.type === "pelvis" && op.floor !== undefined) {
      const { sourceHeight, targetHeight, falloffHeight } = op.floor;
      if (!(sourceHeight > 0 && targetHeight > 0 &&
          Number.isFinite(sourceHeight) && Number.isFinite(targetHeight) &&
          (falloffHeight === undefined ||
            (Number.isFinite(falloffHeight) &&
            falloffHeight > 0))))
        return refusal("operations", axis + ".floor", "Give positive finite standing and falloff heights.");
      if (!props.source.some((bone: Chains.IBone): boolean => bone.id === op.source && bone.parent === null) ||
          !props.target.some((bone: Chains.IBone): boolean => bone.id === op.target && bone.parent === null))
        return refusal("bones", axis, "Choose root pelvis bones for floor-relative travel.");
    }
  }
  const measured = props.operations.some(
    (op) => op.type === "ik" || op.type === "plant",
  );
  const sample = (time: number): Sample => {
    const source = props.pose(time).bones;
    return {
      time,
      source,
      world: measured ? worlds(source, sourceParents) : [],
      target: targetRest.slice(),
    };
  };

  const keys = measured
    ? Array.from({ length: Math.ceil(props.duration * rate) + 1 }, (_, i) =>
        sample(Math.min(i / rate, props.duration)),
      )
    : [];
  const actions: ((s: Sample) => void)[] = [];
  const plants: Chains.IPlanted[] = [];
  const residuals: (number | null)[] = chains.map(() => null);
  const append = (action: (s: Sample) => void) => {
    actions.push(action);
    keys.forEach(action);
  };
  const sourceLength = chains.reduce((sum, c) => sum + c.sourceLength, 0);
  const ratio = sourceLength
    ? chains.reduce((sum, c) => sum + c.targetLength, 0) / sourceLength
    : 1;
  const solvers: ReturnType<typeof AutoMovieCoreMotionChain.prepareReach>[] = [];
  for (const op of props.operations) {
    if (op.type === "pelvis") {
      const a = props.source.findIndex((b) => b.id === op.source);
      const b = props.target.findIndex((b) => b.id === op.target);
      if (a < 0 || b < 0)
        return refusal("bones", "operations", "Choose existing pelvis bones.");
      const h: number = op.horizontal ?? ratio;
      // UE 5.8.1 CL 56057345, PelvisMotionOp.h, FloorConstraintWeight.
      // Root-local Y is world Y here. Measured clearances exclude each
      // pelvis offset. Fade in source space before mapping the descent.
      const floor: typeof op.floor = op.floor;
      const v: number = floor === undefined
        ? (op.vertical ?? ratio)
        : floor.targetHeight / floor.sourceHeight;
      if (floor !== undefined && !(v > 0 && Number.isFinite(v)))
        return refusal("operations", "operations", "Give a representable crotch height ratio.");
      const sourceHeight: number = floor?.sourceHeight ?? 0;
      const falloffHeight: number | undefined = floor?.falloffHeight;
      const delta: number = v - 1;
      const vertical: (dy: number) => number = floor === undefined
        ? (dy: number): number => dy * v
        : (dy: number): number => {
            if (dy >= 0) return dy;
            if (falloffHeight === undefined) return dy * v;
            const height: number = sourceHeight + dy;
            const weight: number = 1 - Math.min(1, Math.max(0, height / falloffHeight));
            return dy * (1 + weight * delta);
          };
      append((s) => {
        const d = V.subtract(
          s.source[a]!.position,
          props.source[a]!.rest.position,
        );
        s.target[b] = {
          ...s.target[b]!,
          position: V.add(targetRest[b]!.position, {
            x: d.x * h,
            y: vertical(d.y),
            z: d.z * h,
          }),
        };
      });
      continue;
    }
    for (const name of op.chains ?? chains.map((c) => c.chain.name)) {
      const index = chains.findIndex((c) => c.chain.name === name);
      const c = chains[index];
      if (!c)
        return refusal("chains", "operations", "Choose a declared chain.");
      const { source, target } = c;
      if (op.type === "fk") {
        const mapping = target.map(
          (_, i) =>
            source[
              Math.round(
                (i * (source.length - 1)) / Math.max(1, target.length - 1),
              )
            ]!,
        );
        append((s) =>
          target.forEach((b, i) => {
            const a = mapping[i]!;
            s.target[b] = {
              ...s.target[b]!,
              rotation: Q.multiply(
                targetRest[b]!.rotation,
                Q.multiply(sourceInverse[a]!, s.source[a]!.rotation),
              ),
            };
          }),
        );
        continue;
      }
      if (!c.sourceLength || !c.targetLength)
        return refusal(
          "reach",
          "chains[" + index + "]",
          "Choose chains with positive length.",
        );
      const root = target[0]!,
        tip = target[target.length - 1]!,
        srcTip = source[source.length - 1]!;
      const joints = target.slice(0, -1);
      const scale = c.targetLength / c.sourceLength;
      const solve = solvers[index] ??= AutoMovieCoreMotionChain.prepareReach({
        chain: joints.map((b) => ({
          ...props.target[b]!,
          link: props.target[b]!.id,
          limit: props.target[b]!.limit ?? { type: "free" },
        })),
        point: targetRest[tip]!.position,
        solver: { type: "fabrik", iterations: 32, tolerance: 1e-6 },
      });
      const spans: Chains.IPlanted[] = [];
      if (op.type === "plant") {
        const plane: number | undefined = op.sourceGround ?? op.ground;
        const ceiling: number = plane === undefined
          ? Infinity
          : plane + (op.tolerance ?? DEFAULT_CONTACT_TOLERANCE);
        let span: Chains.IPlanted | undefined;
        for (let i = 1; i < keys.length; ++i) {
          const prev = keys[i - 1]!,
            next = keys[i]!;
          const from: Point = prev.world[srcTip]!.position;
          const to: Point = next.world[srcTip]!.position;
          if (from.y > ceiling || to.y > ceiling ||
              !withinPlantSpeed(from, to, next.time - prev.time, op.speed)) {
            span = undefined;
            continue;
          }
          if (!span) {
            const point = worlds(prev.target, targetParents)[tip]!.position;
            span = {
              chain: name,
              start: prev.time,
              end: next.time,
              point: { ...point, y: op.ground ?? point.y },
            };
            spans.push(span);
            plants.push(span);
          }
          span.end = next.time;
        }
      }
      const apply = (s: Sample): number | null => {
        const placed = worlds(s.target, targetParents);
        const origin = placed[root]!.position,
          current = placed[tip]!.position;
        let goal: Point;
        if (op.type === "plant") {
          const span = spans.find((p) => s.time >= p.start && s.time <= p.end);
          if (!span) return null;
          const blend = op.blend ?? 0.1;
          const weight =
            blend > 0
              ? Math.min(
                  1,
                  span.start === 0 ? 1 : (s.time - span.start) / blend,
                  span.end === props.duration ? 1 : (span.end - s.time) / blend,
                )
              : 1;
          goal = V.addScaled(current, V.subtract(span.point, current), weight);
        } else {
          const offset = V.subtract(
            s.world[srcTip]!.position,
            s.world[source[0]!]!.position,
          );
          const desired = V.addScaled(origin, offset, scale);
          goal = V.addScaled(
            current,
            V.subtract(desired, current),
            op.weight ?? 1,
          );
        }
        const stretch = c.chain.stretch
          ? Math.max(1, V.distance(goal, origin) / c.targetLength)
          : 1;
        const parent = placed[targetParents[root]!] ?? IDENTITY_FRAME;
        const rootParent = R.prepareCompose(parent)({
          position: V.subtract(
            s.target[root]!.position,
            targetRest[root]!.position,
          ),
          rotation: IDENTITY_FRAME.rotation,
        });
        const result = solve({
          parent: rootParent,
          base: joints.map((b) =>
            Q.multiply(targetInverse[b]!, s.target[b]!.rotation),
          ),
          target: V.addScaled(origin, V.subtract(goal, origin), 1 / stretch),
        });
        for (const [i, b] of target.entries())
          s.target[b] = {
            position: i
              ? V.scale(targetRest[b]!.position, stretch)
              : s.target[b]!.position,
            rotation:
              i < joints.length
                ? Q.multiply(targetRest[b]!.rotation, result.rotations[i]!)
                : s.target[b]!.rotation,
          };
        return result.residual * stretch;
      };
      for (const key of keys) {
        const miss = apply(key);
        if (op.type === "ik" && miss !== null)
          residuals[index] = Math.max(residuals[index] ?? 0, miss);
      }
      actions.push(apply);
    }
  }
  return {
    success: true,
    value: {
      plants: plants.sort((a, b) => a.start - b.start),
      residuals,
      at: (t: number) => {
        const s = sample(Math.min(props.duration, Math.max(0, t)));
        actions.forEach((action) => action(s));
        return { bones: s.target };
      },
    },
  };
}
