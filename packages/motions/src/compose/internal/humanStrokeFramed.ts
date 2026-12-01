import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeSideOf } from "./humanStrokeSideOf";

/*
 * An effector's frame target: a held prop's site as an offset on the held
 * prop, a hand surface's socket.
 */
export function humanStrokeFramed(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionFrameTarget {
  if (effector.type === "held") {
    if (effector.site === undefined)
      return { type: "held", prop: effector.prop };
    const prop: IAutoMovieMotionHumanPropReader["prop"] = context.prop(
      effector.prop,
    ).prop;
    const name: string = effector.site;
    if (
      prop.points[name] === undefined &&
      prop.affordances?.some(
        (a: IAutoMovieAffordance): boolean => a.id === name,
      ) !== true
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "effector.site",
        value: name,
        reason: `${effector.prop} has no site ${name} to stroke with`,
        fix: "name a site the prop declares",
      });
    // The site and the prop's own frame where the prop is as the act starts,
    // read through the frame reader that resolves points and affordances
    // alike.
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: { type: "root", entity: effector.prop }, seconds: 0 },
    );
    const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target: { type: "site", entity: effector.prop, site: name },
        seconds: 0,
      },
    );
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    return {
      type: "offset",
      of: { type: "held", prop: effector.prop },
      transform: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(site.position, frame.position),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, site.rotation),
      },
    };
  }
  const side: AutoMovieHumanSide = humanStrokeSideOf(context, effector);
  const Side: "Left" | "Right" = side === "left" ? "Left" : "Right";
  if (effector.type === "foot")
    return { type: "site", site: `${effector.point ?? "sole"}${Side}` };
  return { type: "site", site: `palm${Side}` };
}
