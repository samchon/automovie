import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 as Vector } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import type { AutoMovieMotionHumanCarrier } from "../../carrier/AutoMovieMotionHumanCarrier";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/** Fit a standing arrival, then time and close the two real grips. */
export function carrierApproachCart(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrier.IApproachCart>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { cart, left = "leftHandle", right = "rightHandle" } = context.params;
  if (left === right) return refused("handles", [left, right], "both hands need distinct cart handles");
  const handles = (["left", "right"] as const).map((side) => {
    AutoMovieMotionHumanEntry.free(context, { side, axis: side });
    const target: IAutoMovieMotionFrameTargetSite = {
      type: "site", entity: cart, site: side === "left" ? left : right,
    };
    return { side, target, frame: AutoMovieMotionHumanFrame.prepareAt(context, { target })(0) };
  });
  const bar: IAutoMovieVector3 = Vector.scale(Vector.add(handles[0]!.frame.position, handles[1]!.frame.position), 0.5);
  const feet: IAutoMovieVector3 = Vector.scale(Vector.add(context.entry.feet.left.ankle, context.entry.feet.right.ankle), 0.5);
  const delta: IAutoMovieVector3 = { x: bar.x - feet.x, y: 0, z: bar.z - feet.z };
  const distance: number = Vector.length(delta);
  const lead: number = AutoMovieMotionHumanStep.chest(context.body);
  if (distance <= lead) return refused("cart", bar, "the cart leaves no space ahead of the performer's chest to approach");
  const available: number = distance - lead;
  const forward: IAutoMovieVector3 = Vector.scale(delta, 1 / distance);
  const yaw: number = Math.atan2(forward.x, forward.z) / AutoMovieEngineQuaternion.DEG2RAD;
  const stand = prepareStandPosture(context.body);
  const pose = preparePosedHumanFrame(context.body);
  const floor: IAutoMovieVector3 = { ...bar, y: 0 };
  function point(gap: number): IAutoMovieVector3 {
    return Vector.addScaled(floor, forward, -(lead + gap));
  }
  function measureFrom(gap: number): IAutoMovieMotionHumanReach.IMeasured[] {
    const posture: IAutoMovieMotionHumanPosture = stand(point(gap), yaw);
    const virtual: IAutoMovieMotionHumanActionContext = {
      ...context,
      entry: { ...context.entry, posture, pose: pose(posture) },
    };
    return handles.map(({ side, target }) => AutoMovieMotionHumanReach.prepareMeasure(virtual, {
      limb: `${side}Arm`, side, target, effector: { type: "hand", side, surface: "grip" }, align: "frame",
    })(0));
  }
  const close = measureFrom(0);
  const far = measureFrom(available);
  let minimum: number = 0;
  let maximum: number = available;
  for (const [i, start] of close.entries()) {
    // On a fixed heading d(g)^2 = d(0)^2 + 2ag + g^2: shifting the
    // shoulder by g leaves the target and its wrist alignment in the world.
    const a: number = (far[i]!.distance ** 2 - start.distance ** 2 - available ** 2) / (2 * available);
    const inside: number = a * a + start.reach ** 2 - start.distance ** 2;
    if (inside <= 0) return refused(`${handles[i]!.side}Handle`, start, "the handle lies outside the standing arm's reach");
    const half: number = Math.sqrt(inside);
    minimum = Math.max(minimum, -a - half);
    maximum = Math.min(maximum, -a + half);
  }
  if (maximum <= minimum) return refused("handles", { minimum, maximum }, "the handles have no common standing reach along this approach");
  const gap: number = (minimum + maximum) / 2;
  const walk = AutoMovieMotionHumanStep.prepareLocomote(context, {
    mode: "walk", path: [point(gap)], speed: "normal", facing: { type: "yaw", yaw },
  });
  if (walk.value === null) return noHumanMotionValue(walk);
  const widths: readonly ReturnType<typeof AutoMovieMotionHumanGrip.width>[] = walk.success
    ? handles.map(({ side, target }) => AutoMovieMotionHumanGrip.width(context, { side, target }))
    : [];
  const widthErrors: readonly IAutoMovieMotionError[] = widths.flatMap((width) => width.success ? [] : width.errors);
  const earlierWarnings: readonly IAutoMovieMotionError[] = [
    ...(walk.warnings ?? []),
    ...widths.flatMap((width) => width.warnings ?? []),
  ];
  if (!walk.success || widthErrors.length !== 0) {
    const errors: readonly IAutoMovieMotionError[] = walk.success ? widthErrors : walk.errors;
    if (walk.value.end <= 0)
      return { success: false, value: null, errors, warnings: earlierWarnings };
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "walk", length: walk.value.end, fixed: true, event: false }],
    });
    const placed = walk.value.place({ phases, start: "walk", end: "end" });
    const warnings: IAutoMovieMotionError[] = [...new Set([...earlierWarnings, ...(placed.warnings ?? [])])];
    if (!placed.success)
      return {
        success: false,
        value: null,
        errors: [...new Set([...errors, ...placed.errors])],
        warnings,
      };
    const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases, base: placed.value, parts: [],
    });
    return { success: false, value, errors, warnings };
  }
  const reached = measureFrom(gap);
  const load = AutoMovieMotionHumanDefaults.number(context, { key: "grip.load" });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "walk", length: walk.value.end, fixed: true, event: false },
      { name: "reachHandles", length: {
        type: "aimed", reach: Math.max(...reached.map(({ travel }) => travel)),
        target: Math.min(...widths.flatMap((width) => width.success ? [width.value] : [])),
      } },
      { name: "handlesOn", length: load.value, still: true },
    ],
  });
  const placed = walk.value.place({ phases, start: "start", end: "reachHandles" });
  const warnings: IAutoMovieMotionError[] = [...earlierWarnings, ...(placed.warnings ?? [])];
  if (!placed.success) return { ...placed, value: null, warnings };
  const base: IAutoMovieMotionHumanPreparedPart = placed.value;
  const arrived = AutoMovieMotionHumanAuthoring.over(context, [base]);
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: { ...base, defaults: [...base.defaults, load.use] },
    parts: handles.map(({ side, target }) => AutoMovieMotionHumanGrip.on(arrived, {
      phases, target, side, start: "reachHandles", time: "handlesOn", take: false,
    })),
    decisive: "handlesOn",
  });
  return warnings.length === 0
    ? prepared
    : { ...prepared, warnings: [...warnings, ...(prepared.warnings ?? [])] };

  function refused(axis: string, value: unknown, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    const finding: IAutoMovieMotionError = toHumanMotionError({
      kind: "reach", axis, value, reason, fix: "stage the performer within reach of two separate cart handles",
    }, context.offset);
    return { success: false, value: null, errors: [finding] };
  }
}
