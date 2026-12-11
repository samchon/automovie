import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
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
): IAutoMovieMotionHumanPreparedPart {
  const release: number = props.phases.time(props.time);
  const motionEnd: number = props.phases.end;
  // The hands take the prop at the entry, or from a rebound of the same act.
  const taken: number =
    props.start === undefined ? 0 : props.phases.time(props.start);
  if (props.start === undefined)
    props.sides.forEach((side: AutoMovieHumanSide): void => {
      motionHumanHeld(context, side, props.prop);
    });
  else if (taken >= release)
    throw new AutoMovieMotionHumanRefusal({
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
    });
  const prepareHeld = () => prepareHumanFrame(context, { type: "held", prop: props.prop })(
    prepareHumanBeneath(context),
  );
  const prepared = props.aim.type === "inherit" ? prepareHeld() : undefined;
  const inherited = prepared?.sample(release);
  const aim: IAutoMovieMotionHumanCustody.IAim<Instant> = props.aim.type === "inherit"
    ? { type: "velocity", velocity: inherited!.velocity }
    : props.aim;
  admitTargetFlight(aim);
  const back: number | undefined =
    aim.type === "rebound" ? props.phases.time(aim.time) : undefined;
  if (back !== undefined && back <= release)
    throw new AutoMovieMotionHumanRefusal({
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
    });
  const reboundProp: IAutoMovieMotionHumanProp | undefined =
    aim.type === "rebound" ? context.prop(props.prop).prop : undefined;
  const restitution: number | undefined = reboundProp?.body?.restitution;
  if (aim.type === "rebound" && restitution === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: `${props.prop} declares no restitution to bounce back with`,
      fix: "give the prop's model a restitution, or launch it at a target",
    });
  const scattered: IScatter = prepareScatter(
    context,
    props.prop,
    aim,
  )(release);
  // A ball (one sphere collider on a portable prop) flies and bounces as a
  // ball, spinning off the surface's friction, not as a sliding point.
  const prop: IAutoMovieMotionHumanProp =
    reboundProp ?? context.prop(props.prop).prop;
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = sphered(prop);
  // The grip offset comes from entry. The parts beneath pose that grip at
  // the launch and, for a rebound, at the return to the same hand.
  const heldAt = (prepared ?? prepareHeld()).at;
  const frame: IAutoMovieRigidTransform = inherited?.transform ?? heldAt(release);
  const point: IAutoMovieVector3 = frame.position;
  // A world aim uses the sphere's centre while the record keeps its origin.
  const aimed: IAutoMovieVector3 = launchAimPoint(frame, sphere, aim.type);
  const receiving: AutoMovieHumanSide | undefined = back === undefined
    ? undefined
    : props.sides.find(
      (side: AutoMovieHumanSide): boolean => context.entry.holds[side] === props.prop,
    );
  const flight: IPlannedAim = prepareReleased(
    context, heldAt, aim, restitution,
  )({
    time: release,
    back,
    point: aimed,
    shift: scattered.shift,
    returning: receiving === undefined ? undefined
      : motionHumanHeld(context, receiving, props.prop),
    ball: back === undefined || sphere === undefined
      ? undefined
      : prepareBounced(prop.body, sphere)(frame),
  });
  const spin = inherited === undefined ? 0 : AutoMovieEngineVector3.length(inherited.angularVelocity);
  const launch: IAutoMovieMotionPropLaunch = {
    prop: props.prop,
    time: release,
    point,
    ...flight,
    touching: props.sides,
    ...(sphere === undefined ? {} : { sphere }),
    ...(inherited === undefined ? {} : { rotation: frame.rotation }),
    ...(inherited === undefined || sphere !== undefined || spin === 0 ? {} : {
      attitude: {
        kind: "spin",
        axis: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(frame.rotation),
          AutoMovieEngineVector3.scale(inherited.angularVelocity, 1 / spin),
        ),
        rate: (spin * 180) / Math.PI,
        rotation: frame.rotation,
      },
    }),
  };
  return prepareHumanPart({
    defaults: scattered.defaults,
    variations: scattered.variations,
    contacts: props.sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact =>
        humanCustodyGrip(
          side,
          props.prop,
          taken / motionEnd,
          release / motionEnd,
          props.followDisplayedHand,
        ),
    ),
    launches: [launch],
    holds:
      back === undefined
        ? []
        : props.sides.map(
            (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedHold => ({
              side,
              prop: props.prop,
              start: back / motionEnd,
              rebound: launch,
            }),
          ),
  });
}
