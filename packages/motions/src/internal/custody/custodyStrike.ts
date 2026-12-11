import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareCustodyStrikeRebound } from "../prop-custody/prepareCustodyStrikeRebound";
import { admitTargetFlight } from "./admitTargetFlight";
import { launchAimPoint } from "./launchAimPoint";
import { prepareAimed } from "./prepareAimed";
import { sphered } from "./sphered";

/**
 * Send a loose prop from its displayed frame at the impact instant.
 */
export function custodyStrike<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IStrike<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { aim }: IAutoMovieMotionHumanCustody.IStrike<Instant> = props;
  if (aim.type !== "deflect") admitTargetFlight(aim);
  const time: number = props.phases.time(props.time);
  const filmTime: number = context.offset + time;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  const held: boolean = reader.holderAt === undefined
    ? prop.held !== undefined ||
      context.entry.holds.left === props.prop ||
      context.entry.holds.right === props.prop
    : reader.holderAt(filmTime) !== undefined;
  if (
    prop.fixed === true ||
    held ||
    (reader.wearerAt === undefined ? prop.worn : reader.wearerAt(filmTime)) !==
      undefined ||
    (reader.mountAt === undefined ? prop.mounted : reader.mountAt(filmTime)) !==
      undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: `${props.prop} is fixed or carried at the impact`,
      fix: "strike a loose prop",
    });
  if (prop.body?.drag !== undefined && aim.type !== "velocity" && aim.type !== "deflect")
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "aim",
      value: aim.type,
      reason: "a target or angle strike needs a drag-free prop",
      fix: "give the strike's initial velocity",
    });
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = sphered(prop);
  const rebound: ReturnType<typeof prepareCustodyStrikeRebound> | undefined =
    aim.type === "deflect"
      ? prepareCustodyStrikeRebound(context, reader, props.effector, aim, time, sphere)
      : undefined;
  const frame: IAutoMovieRigidTransform = rebound?.frame ?? reader.frame(filmTime);
  const velocity: IAutoMovieVector3 = aim.type === "deflect"
    ? rebound!.velocity
    : prepareAimed(
      context, aim,
    )(time, launchAimPoint(frame, sphere, aim.type)).velocity;
  return prepareHumanPart({
    ...(rebound?.contact === undefined ? {} : { defaults: [rebound.contact] }),
    events: props.phases.events().some((event) => event.name === props.time)
      ? []
      : [{ name: props.time, time }],
    launches: [
      {
        prop: props.prop,
        time,
        point: frame.position,
        rotation: frame.rotation,
        velocity,
        ...(sphere === undefined ? {} : { sphere }),
      },
    ],
  });
}
