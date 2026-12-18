import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import type { IHumanFrameReader } from "../reference-frames/IHumanFrameReader";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { prepareLiveHumanFrame } from "../reference-frames/prepareLiveHumanFrame";
import { prepareObservedHumanFrameSample } from "../reference-frames/prepareObservedHumanFrameSample";
import type { IPlannedAim } from "./IPlannedAim";
import type { IScatter } from "./IScatter";
import { admitTargetFlight } from "./admitTargetFlight";
import { launchAimPoint } from "./launchAimPoint";
import { prepareBounced } from "./prepareBounced";
import { prepareReleased } from "./prepareReleased";
import { prepareScatter } from "./prepareScatter";
import { sphered } from "./sphered";

/**
 * Launches a held prop into flight at an instant: a pass, a shot, a throw, a
 * bowl, a dribble's push.
 */
export function custodyLaunch<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ILaunch<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const release: number = props.phases.time(props.time);
  if (props.prop === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "prop",
      value: props.prop,
      reason: "a prop flight needs a named held prop",
      fix: "name the prop the hands release",
    }, context.offset + release);
  const motionEnd: number = props.phases.end;
  // The hands take the prop at the entry, or from a rebound of the same act.
  const taken: number =
    props.start === undefined ? 0 : props.phases.time(props.start);
  const warnings: IAutoMovieMotionError[] = [];
  function decline(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return warnings.length === 0
      ? failure
      : { ...failure, warnings: [...warnings, ...(failure.warnings ?? [])] };
  }
  // Read as the action is entered, only the named hands that hold the prop
  // release it (`ILaunch.holding`); one of them at least must hold it.
  const holders: readonly AutoMovieHumanSide[] = props.holding === true
    ? props.sides.filter(
        (side: AutoMovieHumanSide): boolean => context.entry.holds[side] === props.prop,
      )
    : props.sides;
  const sides: readonly AutoMovieHumanSide[] =
    holders.length === 0 ? props.sides.slice(0, 1) : holders;
  if (props.start === undefined) {
    for (const side of sides) {
      const held: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
        context,
        side,
        props.prop,
      );
      if (!held.success) return decline(held);
      warnings.push(...(held.warnings ?? []));
    }
  } else if (taken >= release)
    return decline(refuseHumanMotion({
      kind: "parameter",
      axis: "from",
      value: taken,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: release,
        unit: "s",
        open: "maximum",
      },
      reason: "the hands would release the prop before they take it",
      fix: "take the prop back at an instant before its release",
    }, context.offset + taken));
  const before: ReturnType<typeof prepareHumanBeneathObservation> = prepareHumanBeneathObservation(
    context,
  );
  const inherited: ReturnType<IHumanFrameReader["sample"]> | undefined = props.aim.type === "inherit"
    ? prepareObservedHumanFrameSample(context, { type: "held", prop: props.prop })(before)(
        release,
      )
    : undefined;
  if (inherited?.success === false) return decline(inherited);
  warnings.push(...(inherited?.warnings ?? []));
  const aim: IAutoMovieMotionHumanCustody.IAim<Instant> = props.aim.type === "inherit"
    ? { type: "velocity", velocity: inherited!.value.velocity }
    : props.aim;
  if (aim.type === "rebound" && aim.time === undefined)
    return decline(refuseHumanMotion({
      kind: "parameter",
      axis: "aim.time",
      value: aim.time,
      reason: "the rebound needs a return instant",
      fix: "name the instant the hand takes the prop back",
    }, context.offset + release));
  const timing: ReturnType<typeof admitTargetFlight> = admitTargetFlight(
    aim,
    context.offset + release,
  );
  if (!timing.success) return decline(timing);
  warnings.push(...(timing.warnings ?? []));
  const back: number | undefined =
    aim.type === "rebound" && aim.time !== undefined ? props.phases.time(aim.time) : undefined;
  if (back !== undefined && back <= release)
    return decline(refuseHumanMotion({
      kind: "parameter",
      axis: "aim.at",
      value: back,
      feasible: {
        kind: "range",
        minimum: release,
        maximum: motionEnd,
        unit: "s",
        open: "minimum",
      },
      reason: "the hand would take the prop back before it is released",
      fix: "take the prop back at an instant after the release",
    }, context.offset + back));
  const binding: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.prop,
    release,
  );
  if (!binding.success) return decline(binding);
  const prop: IAutoMovieMotionHumanProp = binding.value.prop;
  const restitution: number | undefined = aim.type === "rebound"
    ? prop.body?.restitution
    : undefined;
  if (aim.type === "rebound" && restitution === undefined)
    return decline(refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: `${props.prop} declares no restitution to bounce back with`,
      fix: "give the prop's model a restitution, or launch it at a target",
    }, context.offset + release));
  const scatter: ReturnType<typeof prepareScatter> = prepareScatter(
    context,
    props.prop,
    aim,
    release,
  );
  if (!scatter.success) return decline(scatter);
  warnings.push(...(scatter.warnings ?? []));
  const scattered: IScatter = scatter.value;
  // A ball (one sphere collider on a portable prop) flies and bounces as a
  // ball, spinning off the surface's friction, not as a sliding point.
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = sphered(prop);
  // The grip offset comes from entry. The parts beneath pose that grip at
  // the launch and, for a rebound, at the return to the same hand.
  const placed: ReturnType<typeof prepareLiveHumanFrame> | undefined =
    inherited === undefined
      ? prepareLiveHumanFrame(context, { type: "held", prop: props.prop })
      : undefined;
  function heldAt(t: number): ReturnType<IHumanFrameReader["at"]> {
    const posed: ReturnType<typeof before> = before(t);
    if (!posed.success) return posed;
    return withContactWarnings(
      placed!.at((): typeof posed.value => posed.value, t),
      posed,
    );
  }
  const released: ReturnType<typeof heldAt> = inherited === undefined
    ? heldAt(release)
    : { success: true, value: inherited.value.transform };
  if (!released.success) return decline(released);
  warnings.push(...(released.warnings ?? []));
  const frame: IAutoMovieRigidTransform = released.value;
  const point: IAutoMovieVector3 = frame.position;
  // A world aim uses the sphere's centre while the record keeps its origin.
  const aimed: IAutoMovieVector3 = launchAimPoint(frame, sphere, aim.type);
  const receiving: AutoMovieHumanSide | undefined = back === undefined
    ? undefined
    : sides.find(
      (side: AutoMovieHumanSide): boolean => context.entry.holds[side] === props.prop,
    );
  const returned: ReturnType<typeof readMotionHumanHeld> | undefined = receiving === undefined
    ? undefined
    : readMotionHumanHeld(context, receiving, props.prop);
  if (returned?.success === false) return decline(returned);
  warnings.push(...(returned?.warnings ?? []));
  const preparedFlight: ReturnType<ReturnType<typeof prepareReleased>> = prepareReleased(
    context, heldAt, aim, restitution,
  )({
    time: release,
    back,
    point: aimed,
    shift: scattered.shift,
    returning: returned?.value,
    ball: back === undefined || sphere === undefined
      ? undefined
      : prepareBounced(prop.body, sphere)(frame),
  });
  if (!preparedFlight.success) return decline(preparedFlight);
  warnings.push(...(preparedFlight.warnings ?? []));
  const flight: IPlannedAim = preparedFlight.value;
  const spin: number = inherited === undefined
    ? 0
    : AutoMovieCoreVector3.length(inherited.value.angularVelocity);
  const launch: IAutoMovieMotionPropLaunch = {
    prop: props.prop,
    time: release,
    point,
    ...flight,
    touching: sides,
    ...(sphere === undefined ? {} : { sphere }),
    ...(inherited === undefined ? {} : { rotation: frame.rotation }),
    ...(inherited === undefined || sphere !== undefined || spin === 0 ? {} : {
      attitude: {
        kind: "spin",
        axis: AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(frame.rotation),
          AutoMovieCoreVector3.scale(inherited.value.angularVelocity, 1 / spin),
        ),
        rate: (spin * 180) / Math.PI,
        rotation: frame.rotation,
      },
    }),
  };
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    defaults: scattered.defaults,
    variations: scattered.variations,
    contacts: sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact =>
        humanCustodyGrip(
          side,
          launch.prop,
          taken / motionEnd,
          release / motionEnd,
          props.followDisplayedHand,
        ),
    ),
    launches: [launch],
    holds:
      back === undefined
        ? []
        : sides.map(
            (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedHold => ({
              side,
              prop: launch.prop,
              start: back / motionEnd,
              rebound: launch,
            }),
          ),
  });
  return warnings.length === 0
    ? { success: true, value }
    : { success: true, value, warnings };
}
