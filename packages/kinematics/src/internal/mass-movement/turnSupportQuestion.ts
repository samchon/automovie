import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactWrench } from "./IContactWrench";
import type { ILevelFrame } from "./ILevelFrame";
import type { ISupportQuestion } from "./ISupportQuestion";
import { prepareLevelFrame } from "./prepareLevelFrame";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Turn what a motion asks of its contacts upright, square to the weight or, where that pulls down, to the force.
 *
 * @param wrench What the contacts have to give, in world axes.
 */
export function turnSupportQuestion(
  { gravity, contacts, centre: about }: Pick<AutoMovieKinematicsMassSupport.IProps, "gravity" | "contacts" | "centre">,
  wrench: IContactWrench,
): ISupportQuestion {
  const length: number = V.length(wrench.force);
  const fall: number = V.length(gravity);
  const up: Vector = fall > 0
    ? V.scale(gravity, -1 / fall)
    : { x: 0, y: 1, z: 0 };
  // Contacts that pull the bodies down are read square to the force instead of the weight.
  const frame: ILevelFrame = prepareLevelFrame(
    length > 0 && V.dot(wrench.force, up) <= ROUNDING * length
      ? V.scale(wrench.force, 1 / length)
      : up,
  );
  const origin = contacts[0]?.corners[0] ?? about;
  const relative = (point: Vector): Vector => frame.enter(
    V.subtract(point, origin),
  );
  const turned: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
    (contact) => ({
      ...contact,
      corners: contact.corners.map(relative),
      habit: contact.habit && contact.habit.map(relative),
      normal: contact.normal && frame.enter(contact.normal),
      ...(contact.slides ? { slides: { ...contact.slides, against: frame.enter(contact.slides.against) } } : {}),
      ...(contact.passes ? { passes: { ...contact.passes, along: frame.enter(contact.passes.along) } } : {}),
    }),
  );
  const asked: IContactWrench = {
    ...wrench,
    force: frame.enter(wrench.force),
    moment: frame.enter(wrench.moment),
    shift: frame.enter(wrench.shift),
  };
  const centre: Vector = relative(about);
  const near: number = ROUNDING *
    Math.max(V.length(centre), ...turned.flatMap(({ corners }) =>
      corners.map((corner) => V.length(corner) + V.distance(corner, centre))));
  const line: Vector = V.add(centre, asked.shift);
  return {
    origin,
    frame,
    asked,
    centre,
    line,
    question: {
      contacts: turned,
      force: asked.force,
      twist: asked.twist,
      height: line.y,
      near,
    },
  };
}
