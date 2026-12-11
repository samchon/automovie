import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Prepare a keeper's sideways arrival or a forward slide from a real push. */
export function prepareGroundDefense(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanDive.IGoalkeeperDive | IAutoMovieMotionHumanDive.ISlidingTackle
  >,
): IAutoMovieMotionHumanPrepared {
  const p = context.params;
  const tackle = "lean" in p;
  const mirror = p.side === "left" ? 1 : -1;
  const heading = AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "root" } })(0).rotation;
  const local = AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.inverse(heading), p.velocity);
  const along = tackle ? local.z : mirror * local.x;
  if (!(along > 0))
    throw createHumanMotionAbort({
      kind: "parameter", axis: "velocity", value: p.velocity,
      reason: tackle ? "the tackle has to travel forward" : "the dive has to travel toward its selected side",
      fix: "aim the supported launch where the action carries the actor",
    });
  const bound = HumanMotionBound;
  const push = bound.above("push", p.push, 0, "s");
  const settle = bound.above("settle", p.settle, 0, "s");
  const friction = bound.above("friction", p.friction, 0);
  const twists = tackle ? mirror * bound.within("lean", p.lean, 0, 0.25, "turns", "both") : 0;
  const launch = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "push", length: push, fixed: true }],
  });
  const takeoff = AutoMovieMotionHumanFlight.takeoff(context, {
    phases: launch,
    start: "start",
    time: "end",
    feet: p.feet,
    velocity: p.velocity,
    arms: !tackle,
  });
  const pushed = AutoMovieMotionHumanAuthoring.over(context, [takeoff]);
  const turn: Omit<IAutoMovieMotionHumanFlight.IMeasureRotate, "release"> = {
    axis: tackle ? "transverse" : "sagittal",
    somersaults: tackle ? -0.25 : mirror * 0.25,
    twists,
    shape: "straight",
    velocity: p.velocity,
    land: AutoMovieMotionHumanFoot.entryContact(context, p.feet === "both" ? p.side : p.feet).target,
    landing: "body",
    landingPlacement: "height",
  };
  const measured = requireHumanValidation(AutoMovieMotionHumanFlight.measureRotate(pushed, {
    ...turn,
    release: push,
  }));
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: push, fixed: true, event: false },
      { name: "flight", length: measured.duration, fixed: true },
      { name: "touchdown", length: settle, fixed: true },
    ],
  });
  const { ends: _airborne, ...flight } = AutoMovieMotionHumanFlight.rotate(pushed, {
    ...turn,
    phases,
    start: "flight",
    end: "touchdown",
  });
  const slide = AutoMovieMotionHumanBase.slide(
    AutoMovieMotionHumanAuthoring.over(context, [takeoff, flight]),
    {
      phases,
      approach: "flight",
      start: "touchdown",
      end: "end",
      part: tackle ? `${p.side}Hip` : `${p.side}Side`,
      friction,
    },
  );
  const share = launch.end / phases.end;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    family: tackle ? "slidingTackle" : "goalkeeperDive",
    base: {
      ...takeoff,
      contacts: takeoff.contacts.map((contact) => ({
        ...contact,
        start: contact.start * share,
        end: contact.end * share,
      })),
    },
    parts: [flight, slide],
    decisive: "touchdown",
  });
}
