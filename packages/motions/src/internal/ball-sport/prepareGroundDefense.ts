import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { floor as humanSupportFrameFloor } from "../carrier-support/human-support-frame/floor";
import type { ISportFlight } from "../field-athletics/ISportFlight";
import { prepareSportFlight } from "../field-athletics/prepareSportFlight";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/** Prepare a keeper's sideways arrival or a forward slide from a real push. */
export function prepareGroundDefense(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanDive.IGoalkeeperDive | IAutoMovieMotionHumanDive.ISlidingTackle
  >,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const p: typeof context.params = context.params;
  const tackle: boolean = "lean" in p;
  const mirror: number = p.side === "left" ? 1 : -1;
  const heading: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "root" } })(
      0,
    );
  if (!heading.success) return heading;
  const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(heading.value.rotation),
    p.velocity,
  );
  const along: number = tackle ? local.z : mirror * local.x;
  if (!(along > 0))
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter", axis: "velocity", value: p.velocity,
      reason: tackle ? "the tackle has to travel forward" : "the dive has to travel toward its selected side",
      fix: "aim the supported launch where the action carries the actor",
    }), heading);
  const { push, settle, friction }: typeof p = p;
  for (const [axis, value, unit] of [
    ["push", push, "s"],
    ["settle", settle, "s"],
    ["friction", friction, ""],
  ] as const) {
    const bound: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit,
      },
    );
    if (!bound.success) return withContactWarnings(bound, heading);
  }
  const lean: ReturnType<typeof admitHumanNumericRange> = "lean" in p
    ? admitHumanNumericRange("lean", p.lean, {
        kind: "range",
        minimum: 0,
        maximum: 0.25,
        open: "both",
        unit: "turns",
      })
    : { success: true as const, value: 0 };
  if (!lean.success) return withContactWarnings(lean, heading);
  const entryTarget = AutoMovieMotionHumanFoot.entryContact(
    context,
    p.feet === "both" ? p.side : p.feet,
  ).target;
  // On a running heel-strike entry, the foot contact target sits at the
  // elevated sole centre rather than the supporting floor plane checked by
  // AutoMovieMotionHumanBase.slide. Align the landing plane height to the
  // floor datum so the airborne exterior touches the ground at slide start.
  const floorHeight: number = humanSupportFrameFloor(
    context.body,
    context.entry,
  );
  const land = entryTarget.type === "world"
    ? {
        ...entryTarget,
        transform: {
          ...entryTarget.transform,
          position: { ...entryTarget.transform.position, y: floorHeight },
        },
      }
    : entryTarget;
  return withContactWarnings(prepareSportFlight(context, {
    family: tackle ? "slidingTackle" : "goalkeeperDive",
    push,
    settle,
    feet: p.feet,
    arms: true,
    turn: {
      axis: tackle ? "transverse" : "sagittal",
      somersaults: tackle ? "hipFirst" : mirror * 0.25,
      twists: mirror * lean.value,
      shape: "straight",
      velocity: p.velocity,
      land,
      landing: "body",
      landingPlacement: "height",
    },
    receive(
      flying: IAutoMovieMotionHumanActionContext,
      phases: Parameters<ISportFlight["receive"]>[1],
    ): ReturnType<ISportFlight["receive"]> {
      return AutoMovieMotionHumanBase.slide(flying, {
        phases,
        approach: "flight",
        start: "touchdown",
        end: "end",
        part: tackle ? `${p.side}Hip` : `${p.side}Side`,
        friction,
      });
    },
  }), heading);
}
