import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCrossing } from "../../authoring/AutoMovieMotionHumanCrossing";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanSport } from "../../sport/AutoMovieMotionHumanSport";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Place a one-foot launch, back-first turning flight and mat reception. */
export function prepareFosburyFlop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.IFosburyFlop>,
): IAutoMovieMotionHumanPrepared {
  const p: AutoMovieMotionHumanSport.IFosburyFlop = context.params;
  const push: number = AutoMovieMotionHumanRefusal.Bound.above("push", p.push, 0, "s");
  const absorb: number = AutoMovieMotionHumanRefusal.Bound.above("absorb", p.absorb, 0, "s");
  const launch = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "push", length: push, fixed: true, event: false }],
  });
  const takeoff: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.takeoff(context, {
    phases: launch,
    start: "start",
    time: "end",
    feet: p.takeoffFoot,
    velocity: p.velocity,
  });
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
  const measured = requireHumanValidation(AutoMovieMotionHumanFlight.measureRotate(under, {
    ...turn,
    release: push,
  }));
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: push, fixed: true, event: false },
      { name: "flight", length: measured.duration, fixed: true },
      { name: "landing", length: absorb, fixed: true, event: false },
    ],
  });
  const rotating: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.rotate(under, {
    ...turn,
    phases,
    start: "flight",
    end: "landing",
  });
  const flying: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [takeoff, rotating]);
  const reception: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.landOnMat(flying, {
    phases,
    start: "flight",
    through: "landing",
    end: "end",
    mat: p.mat,
    land: "back",
    frequency: p.frequency,
    travel: p.travel,
  });
  AutoMovieMotionHumanCrossing.clear(flying, { obstacles: [p.bar], end: phases.time("landing") });
  const share: number = launch.end / phases.end;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    family: "fosburyFlop",
    base: {
      ...takeoff,
      contacts: takeoff.contacts.map((contact) => ({
        ...contact,
        start: contact.start * share,
        end: contact.end * share,
      })),
    },
    parts: [rotating, reception],
    decisive: "touchdown",
  });
}
