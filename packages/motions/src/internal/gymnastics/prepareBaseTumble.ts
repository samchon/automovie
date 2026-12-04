import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanMaterialContactFloor } from "../material-contact/posture/prepareHumanMaterialContactFloor";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/** Rotate a fixed shape about an exterior point already bearing on level ground. */
export function prepareBaseTumble<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITumble<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const { phases, axis, turns } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (turns === 0 || !Number.isFinite(turns))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "turns", value: turns,
      reason: "the spin needs a nonzero finite turn count",
      fix: "give a signed count of turns",
    });
  if (!(0 <= start && start < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      reason: "the spin needs a nonempty window inside the action",
      fix: "order start and end within the phases",
    });
  if (axis !== "vertical" || props.posture !== undefined || props.slope !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "axis", value: axis,
      reason: "only a vertical spin inherits one invariant exterior pivot",
      fix: "use the vertical axis with the displayed shape on level ground",
    });
  if (entry.base.kind !== "lying" || (context.beneath?.length ?? 0) !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "base", value: entry.base.kind,
      reason: "the spin starts on a fixed lying base",
      fix: "enter lying on the named pivot",
    });
  const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find((contact): boolean =>
      contact.support.kind === "ground" &&
      (props.on === undefined ? contact.part === "back" : contact.region === props.on),
    );
  if (bearing === undefined || bearing.support.kind !== "ground") refusePivot();
  const height: number = bearing.support.height ?? 0;
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const bones: readonly AutoMovieHumanoidBone[] =
    bearing.region !== undefined
      ? [body.surfaces.regions[bearing.region].bone]
      : bearing.material !== undefined
        ? [bearing.material.bone]
        : ["spine", "chest", "upperChest"];
  const material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    prepareHumanMaterialContactFloor(body, bones)(pose, height);
  if (material === undefined || Math.abs(material.clearance) > AutoMovieEngineFilmTolerance.SITE)
    refusePivot();
  const about: IAutoMovieVector3 = { ...material.point, y: height };
  const progress: (time: number) => number =
    AutoMovieMotionHumanPhases.prepareProgress({ from: start, to: end });
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  const degrees: number = 360 * turns;
  const events: IAutoMovieMotionEvent[] = [];
  for (let i: number = 1; i <= Math.abs(turns); i++) {
    const share: number = i / Math.abs(turns);
    const time: number = share === 1
      ? end
      : AutoMovieEngineMath.bracketedRoot(
          (time): number => progress(time) - share,
          start,
          end,
          1e-9,
        );
    events.push({ name: `turn${i}`, time });
  }
  const terminal: IAutoMovieMotionHumanPosture = turned(degrees);
  return prepareHumanPlan({
    end: phases.end,
    events,
    contacts: [{ ...bearing, kind: "bear", material, start: 0, end: 1 }],
    base: entry.base,
    hands: ["left", "right"],
    posture: (time): IAutoMovieMotionHumanPosture =>
      time <= start
        ? pose
        : time >= end
          ? terminal
          : turned(degrees * progress(time)),
  });

  function turned(angle: number): IAutoMovieMotionHumanPosture {
    return { ...pose, rotation: { about, turn: rotation(angle) } };
  }
  function refusePivot(): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "on",
      value: props.on ?? "back",
      reason: "the named pivot is not an exterior ground contact of the displayed body",
      fix: "enter lying with the named region touching the ground",
    });
  }
}
