import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareStoodHumanTravel as prepareStood } from "../body-kinematics/prepareStoodHumanTravel";
import { runningHumanTravel as running } from "../locomotion/runningHumanTravel";
import { walkWalking } from "../locomotion/walkWalking";
import { WALK_FROUDE } from "./WALK_FROUDE";
import { planHumanGait } from "./planHumanGait";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { runGait } from "./runGait";

/**
 * A route's walk or run as the gait law plans it from the entry, or from the
 * stance a measured route states, its target read at `t` since the action's
 * start.
 */
export function prepareRoutedHumanTravel(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoute &
    Pick<IAutoMovieMotionHumanBase.IRouteMeasure, "stance">,
): (t: number) => IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  const pace: IAutoMovieMotionHumanBase.IRoute["pace"] = props.pace;
  const gait: IAutoMovieMotionHumanWalkGait =
    pace !== undefined && running(pace)
      ? runGait(pace)
      : walkWalking(
          pace === "slow"
            ? WALK_FROUDE.slow
            : pace === "fast"
              ? WALK_FROUDE.fast
              : WALK_FROUDE.normal,
        );
  const stance: IAutoMovieMotionHumanActionContext["entry"] | undefined =
    props.stance === undefined
      ? undefined
      : prepareStood(context)(props.stance);
  function prepareRead(
    target: IAutoMovieMotionFrameTarget,
  ): (t: number) => IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.prepareAt(context, { target });
  }
  const arrivalAt: (t: number) => IAutoMovieRigidTransform = prepareRead(
    props.target,
  );
  const viaAt: readonly ((t: number) => IAutoMovieRigidTransform)[] | undefined =
    props.via?.map(prepareRead);
  const toward: ((t: number) => IAutoMovieRigidTransform) | undefined =
    props.facing === undefined ||
    props.facing === "path" ||
    props.facing.type === "yaw"
      ? undefined
      : prepareRead(props.facing);
  const held: IAutoMovieMotionHumanWalkParams["facing"] =
    typeof props.facing === "object" && props.facing.type === "yaw"
      ? props.facing
      : undefined;
  return (t: number): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> => {
    const arrival: IAutoMovieRigidTransform = arrivalAt(t);
    const ahead: IAutoMovieVector3 | undefined =
      props.arrivalFacing === "path"
        ? undefined
        : AutoMovieEngineQuaternion.rotateVector(arrival.rotation, {
            x: 0,
            y: 0,
            z: 1,
          });
    const via: IAutoMovieVector3[] | undefined = viaAt?.map(
      (read): IAutoMovieVector3 => read(t).position,
    );
    const facing: IAutoMovieMotionHumanWalkParams["facing"] =
      toward === undefined
        ? held
        : { type: "toward", toward: toward(t).position };
    const common: Omit<IAutoMovieMotionHumanWalkParams, "pace" | "facing"> = {
      to: arrival.position,
      ...(ahead === undefined
        ? {}
        : { face: (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI }),
      ...(via === undefined ? {} : { via }),
      ...(props.manner === undefined ? {} : { manner: props.manner }),
      ...(props.station === undefined ? {} : { station: props.station }),
      ...(props.cadence === undefined ? {} : { cadence: props.cadence }),
      ...(props.on === undefined ? {} : { on: props.on }),
      ...(props.elbows === undefined ? {} : { elbows: props.elbows }),
      ...(props.stride === undefined ? {} : { stride: props.stride }),
      ...(props.armSwing === undefined ? {} : { armSwing: props.armSwing }),
    };
    // Styling overlays the chosen walking or running gait.
    const params: Omit<IAutoMovieMotionHumanWalkParams, "pace"> = {
      ...common,
      ...(facing === undefined || (pace !== undefined && running(pace))
        ? {}
        : { facing }),
    };
    const planned = planHumanGait(
      {
        ...context,
        ...(stance === undefined ? {} : { entry: stance }),
        offset: context.offset + t,
        params,
      },
      {
        gait: { ...gait, ...props.gait },
        ...(props.on === undefined ? {} : { on: props.on }),
      },
    );
    if (!planned.success && planned.value === null) return { ...planned, value: null };
    const lowered: IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, null> = readHumanValidation(context, () => planHumanAction(planned.value!, context), t);
    if (lowered.success) return { ...planned, value: lowered.value };
    return {
      ...lowered,
      errors: planned.success ? lowered.errors : [...planned.errors, ...lowered.errors],
      ...(planned.warnings === undefined ? {} : { warnings: planned.warnings }),
    };
  };
}
