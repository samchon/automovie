import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieConstraintError,
  IAutoMovieMotionError,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionMovementRecurring as Recurring,
} from "@automovie/interface";

import type { IRecurringForm } from "./IRecurringForm";
import type { IRecurringSpan } from "./IRecurringSpan";
import { movementFinding } from "./movementFinding";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareLeggedKeys } from "./prepareLeggedKeys";
import { routeIndex } from "./routeIndex";
import { scheduleRecurring } from "./scheduleRecurring";
import { solveMovement } from "./solveMovement";

export function bindRecurring(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<Recurring>,
): IAutoMovieMotionMovementOutput {
  const { start, end, acts, chain } = movement;
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError | IAutoMovieConstraintError>[] = [];
  const failure = (): IAutoMovieMotionMovementOutput =>
    ({
      type: "movement",
      occurrence,
      value: { success: false, value: null, errors },
    });
  if (!(end > start && Number.isFinite(end - start)))
    errors.push(movementFinding(occurrence, "end", end, "The standing window must advance by finite seconds."));
  let subject: Context.IData<Recurring.IForm> | undefined;
  let standing: Moved.IBody | undefined;
  function bind(
    group: "acts" | "chain",
    index: number,
    forms: readonly Context.IData<Recurring.IForm>[],
  ): IRecurringForm[] {
    const result: IRecurringForm[] = [];
    for (const [i, form] of forms.entries()) {
      const use: IAutoMovieMotionOccurrence = {
        ...occurrence,
        path: [...occurrence.path, group, String(index), "forms", String(i)],
      };
      subject ??= form;
      const { model, ground } = form;
      const scope = subject.model.scope;
      if (model.target !== subject.model.target || model.id !== subject.model.id ||
          model.scope?.length !== scope?.length ||
          model.scope?.some(({ id, type }, j) => id !== scope?.[j]?.id || type !== scope?.[j]?.type))
        errors.push(movementFinding(use, "model", model.id, "Every form must move the same animal."));
      if (form.trajectory || ground.type !== "plane" || subject.ground.type !== "plane" ||
          ground.height !== subject.ground.height)
        errors.push(movementFinding(use, "ground", ground, "Every form needs the same stationary plane.", "service"));
      const clock = prepareLeggedKeys(form);
      if (!clock) {
        errors.push(
          movementFinding(
            use,
            "keys",
            form.type,
            "The form needs an advancing local clock.",
          ),
        );
        continue;
      }
      const { keys, shakes } = clock;
      const nested = solveMovement(request, use, {
        ...form,
        type: "leggedPose",
        keys,
        shakes,
      }).value;
      if (!nested.success) {
        errors.push(...nested.errors);
        continue;
      }
      const body: Moved.IBody = nested.value.bodies[0]!;
      if (!Number.isFinite(body.end - body.start) ||
          [keys[0]!, keys.at(-1)!].some((key) => key.posture !== "stand" ||
            key.pitch || key.shift?.x || key.shift?.y || key.shift?.z ||
            key.reaches?.some(({ point, frame }) => frame !== "rest" ||
              !("x" in point) || point.x || point.y || point.z) ||
            Object.keys(key.directions ?? {}).length ||
            Object.values(key.turns ?? {}).some((turn) => turn?.some((angle) => angle !== 0)))) {
        errors.push(
          movementFinding(
            use,
            "keys",
            form.type,
            "A recurring form must start and end at rest.",
          ),
        );
        continue;
      }
      standing ??= body;
      const turns: Set<string> = new Set(keys.flatMap((key) =>
        [...Object.keys(key.turns ?? {}), ...Object.keys(key.directions ?? {})]));
      for (const shake of shakes ??
        [])
        for (const link of shake.links) turns.add(link);
      result.push({
        body,
        turns: [...turns],
        support: keys.some(
          (key) => key.posture !== "stand" || key.pitch || key.shift || key.reaches?.length,
        ),
      });
    }
    return result;
  }
  const forms: IRecurringForm[][] = acts.map((act, i) => {
    if (!act.forms.length)
      errors.push(movementFinding(occurrence, `acts.${i}.forms`, act.forms, "An act needs at least one form."));
    const prepared: IRecurringForm[] = bind("acts", i, act.forms);
    const { often } = act;
    if (often.type === "rate" ? !(often.rate > 0 && Number.isFinite(often.rate)) :
      !(often.share > 0 && often.share < 1))
      errors.push(movementFinding(occurrence, `acts.${i}.often`, often, "Use a positive finite rate or a share strictly between zero and one."));
    return prepared;
  });
  if (chain && chain.length < 2)
    errors.push(movementFinding(occurrence, "chain", chain.length, "Transitions need at least two states."));
  const ids: Set<string> = new Set(chain?.map(({ id }) => id));
  const seen: Set<string> = new Set();
  const states: IRecurringForm[][] = (chain ?? []).map((
    { id, forms, stays, next },
    i,
  ) => {
    if (seen.has(id))
      errors.push(movementFinding(occurrence, `chain.${i}.id`, id, "Duplicate state."));
    seen.add(id);
    const prepared: IRecurringForm[] = bind("chain", i, forms);
    if (!(stays >= 0 && stays < 1))
      errors.push(movementFinding(occurrence, `chain.${i}.stays`, stays, "The stay probability must be in [0, 1)."));
    let sum: number = 0;
    for (const [name, weight] of Object.entries(next)) {
      if (
        name === id || !ids.has(name) || !(weight >= 0 && Number.isFinite(weight))
      )
        errors.push(movementFinding(occurrence, `chain.${i}.next.${name}`, weight, "Weight another state by a finite nonnegative amount."));
      else sum += weight;
    }
    if (!(sum > 0 && Number.isFinite(sum)))
      errors.push(movementFinding(occurrence, `chain.${i}.next`, next, "A state needs positive finite outgoing weight."));
    return prepared;
  });
  if (!subject)
    errors.push(movementFinding(occurrence, "acts", acts, "At least one form must identify the standing animal."));
  if (errors.length || !standing?.entity) return failure();
  const rig = prepareEntityRig(standing.entity, new Set());
  const tracks: IRecurringSpan[][] | null = scheduleRecurring(
    movement,
    forms,
    states,
  );
  if (!tracks || !rig) {
    errors.push(
      movementFinding(
        occurrence,
        "acts",
        acts,
        "The forms and their frequencies must fit advancing standing clocks.",
      ),
    );
    return failure();
  }
  const rest: IAutoMovieMotionPose = standing.pose(standing.start);
  function pose(time: number): IAutoMovieMotionPose {
    const t: number = Math.min(end, Math.max(start, time));
    let body: IAutoMovieMotionPose | undefined;
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    for (const track of tracks!) {
      const span: IRecurringSpan = track[routeIndex(
        track,
        t,
        (row) => row.start,
      )]!;
      if (t < span.start || t >= span.end) continue;
      const { form } = span;
      const local: number = form.body.start + (t -
        span.start) / (span.end -
        span.start) *
        (form.body.end - form.body.start);
      const value: IAutoMovieMotionPose = form.body.pose(local);
      if (form.support) body = value;
      else for (const id of form.turns) links[id] = value.links[id]!;
    }
    body ??= structuredClone(rest);
    return { ...body, links: { ...body.links, ...links } };
  }
  const body: Moved.IBody = {
    entity: standing.entity,
    start,
    end,
    cycles: [],
    instants: [],
    pose,
    rate: () => null,
    frame: (type, id, time) => rig.frame(pose(time), type, id),
  };
  return {
    type: "movement",
    occurrence,
    value: { success: true, value: { bodies: [body] } },
  };
}
