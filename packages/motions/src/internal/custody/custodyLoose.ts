import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

/**
 * Looses a prop that rests on a launcher the hand holds back (an arrow on a
 * drawn string, a dart in a blowpipe): at the instant the hand opens, the
 * prop leaves along its own line from one of its points to another, at the
 * launcher's speed plus the releasing hand's velocity.
 */
export function custodyLoose<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ILoose<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if (props.speed < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: props.speed,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m/s" },
      reason: "a loosed prop leaves at a speed that is not negative",
      fix: "give the launcher's launch speed in metres per second",
    });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  function local(axis: "from" | "to", name: string): IAutoMovieVector3 {
    const point: IAutoMovieMotionHumanProp["points"][string] | undefined =
      reader.prop.points[name];
    if (point === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis,
        value: `${props.prop}.${name}`,
        feasible: {
          kind: "alternatives",
          values: Object.keys(reader.prop.points),
        },
        reason: `${props.prop} has no point named ${name}`,
        fix: "name points the loosed prop declares",
      });
    return point.point;
  }
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      local("to", props.to),
      local("from", props.from),
    ),
  );
  const release: number = props.phases.time(props.time);
  const frame: IAutoMovieRigidTransform = reader.frame(
    context.offset + release,
  );
  // The releasing hand's velocity on the body the parts beneath carry.
  const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareSample(
    context,
    {
      target: {
        type: "link",
        link: props.side === "left" ? "leftHand" : "rightHand",
      },
    },
  )(release).velocity;
  return prepareHumanPart({
    launches: [
      {
        prop: props.prop,
        time: release,
        point: frame.position,
        rotation: frame.rotation,
        velocity: AutoMovieEngineVector3.add(
          hand,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, along),
            props.speed,
          ),
        ),
      },
    ],
  });
}
