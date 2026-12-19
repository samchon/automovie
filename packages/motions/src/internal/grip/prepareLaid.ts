import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { humanCustodyFrame } from "../prop-custody/humanCustodyFrame";
import { UP } from "../reference-frames/UP";
import type { IGrasp } from "./IGrasp";
import type { ILaid } from "./ILaid";
import { defaulted } from "./defaulted";

/**
 * The goal that sets a gripped prop down on its destination, as
 * `AutoMovieMotionHumanCustody.place` sets a held one down: the prop's `via`
 * site (its origin when absent) laid on the destination's frame, opposed to a
 * worn region's surface when neither a seat nor an offset is given and free to
 * spin on it, with the `place.setback` default's straight last stretch and the
 * same retreat.
 */
export function prepareLaid(
  context: IAutoMovieMotionHumanActionContext,
  grasp: IGrasp,
  prop: string,
  place: IAutoMovieMotionHumanGrip.IPlace,
): (t: number) => IAutoMovieResult<ILaid, IAutoMovieMotionError, null> {
  const setback: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "place.setback",
  );
  // A stated seat or offset is the socket's own frame, met frame to frame.
  const flat: boolean =
    place.target.type === "wear" && place.target.offset === undefined &&
    place.target.seat === undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: {
      type: "held",
      prop,
      ...(place.via === undefined ? {} : { site: place.via }),
    },
    target: humanCustodyFrame(place.target),
    align: flat ? "contact" : "frame",
    setback: setback.value,
    retreat: setback.value,
    track: "frozen",
  };
  if (place.freedom !== undefined) {
    const freedom: IAutoMovieMotionContactFreedom = place.freedom;
    return (): IAutoMovieResult<ILaid, IAutoMovieMotionError, null> => ({
      success: true,
      value: { goal: { ...goal, freedom }, use: setback.use },
    });
  }
  if (!flat)
    return (): IAutoMovieResult<ILaid, IAutoMovieMotionError, null> => ({ success: true, value: { goal, use: setback.use } });
  const point: ReturnType<typeof prepareReferenceFrameAt> =
    prepareReferenceFrameAt(context, {
      target:
        place.via === undefined
          ? { type: "root", entity: prop }
          : { type: "site", entity: prop, site: place.via },
    });
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    grasp.hand!,
  );
  return (t: number): IAutoMovieResult<ILaid, IAutoMovieMotionError, null> => {
    const site: ReturnType<typeof point> = point(t);
    if (!site.success) return site;
    return { ...site, value: {
    goal: {
      ...goal,
      freedom: {
        type: "slab",
        // The laid site's +Y, into the surface, in the closed hand's frame.
        normal: AutoMovieCoreQuaternion.rotateVector(
          inverse,
          AutoMovieCoreQuaternion.rotateVector(site.value.rotation, UP),
        ),
      },
    },
    use: setback.use,
    } };
  };
}
