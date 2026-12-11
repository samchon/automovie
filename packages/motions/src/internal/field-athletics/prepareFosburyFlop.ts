import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCrossing } from "../../authoring/AutoMovieMotionHumanCrossing";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanSport } from "../../sport/AutoMovieMotionHumanSport";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/** Place a one-foot launch, back-first turning flight and mat reception. */
export function prepareFosburyFlop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.IFosburyFlop>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const p: AutoMovieMotionHumanSport.IFosburyFlop = context.params;
  const pushTime = admitHumanNumericRange("push", p.push, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!pushTime.success) return pushTime;
  const absorption = admitHumanNumericRange("absorb", p.absorb, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!absorption.success) return absorption;
  const push = pushTime.value;
  const absorb = absorption.value;
  const launch = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "push", length: push, fixed: true, event: false }],
  });
  const departure = AutoMovieMotionHumanFlight.takeoff(context, {
    phases: launch,
    start: "start",
    time: "end",
    feet: p.takeoffFoot,
    velocity: p.velocity,
  });
  if (!departure.success) return departure;
  const takeoff: IAutoMovieMotionHumanPreparedPart = departure.value;
  const under: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [takeoff]);
  const turn: Omit<IAutoMovieMotionHumanFlight.IMeasureRotate, "release"> = {
    // A half yaw reverses the pitch axis in the rotation owner's order.
    somersaults: p.twists === 0 ? -0.25 : 0.25,
    twists: p.twists,
    shape: "arch",
    velocity: p.velocity,
    land: p.to ?? p.mat,
    landing: "body",
    ...(p.to === undefined ? { landingPlacement: "height" } : {}),
  };
  const measured = AutoMovieMotionHumanFlight.measureRotate(under, {
    ...turn,
    release: push,
  });
  if (!measured.success) return {
    ...measured,
    value: AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: launch, base: takeoff, parts: [], family: "fosburyFlop",
    }),
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: push, fixed: true, event: false },
      { name: "flight", length: measured.value.duration, fixed: true },
      { name: "landing", length: absorb, fixed: true, event: false },
    ],
  });
  const rotation = AutoMovieMotionHumanFlight.rotate(under, {
    ...turn,
    phases,
    start: "flight",
    end: "landing",
  });
  if (!rotation.success) return {
    ...rotation,
    value: AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: takeoff,
      parts: rotation.value === null ? [] : [rotation.value],
      family: "fosburyFlop",
    }),
  };
  const { ends: _airborne, ...rotating } = rotation.value;
  const flying: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [takeoff, rotating]);
  const reception = AutoMovieMotionHumanFlight.landOnMat(flying, {
    phases,
    start: "flight",
    through: "landing",
    end: "end",
    mat: p.mat,
    land: "back",
    frequency: p.frequency,
    travel: p.travel,
  });
  if (reception.success)
    AutoMovieMotionHumanCrossing.clear(flying, { obstacles: [p.bar], end: phases.time("landing") });
  const share: number = launch.end / phases.end;
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: reception.success ? phases : { ...phases, events: () => [] },
    family: "fosburyFlop",
    base: {
      ...takeoff,
      contacts: takeoff.contacts.map((contact) => ({
        ...contact,
        start: contact.start * share,
        end: contact.end * share,
      })),
    },
    parts: reception.success ? [rotating, reception.value] : [rotation.value],
    ...(reception.success ? { decisive: "touchdown" } : {}),
  });
  return { ...reception, value };
}
