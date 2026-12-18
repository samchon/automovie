import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { UP } from "../reference-frames/UP";
import { ZERO } from "../reference-frames/ZERO";
import type { IDriven } from "./IDriven";
import { readSwingLine } from "./readSwingLine";
import { slideAxis } from "./slideAxis";

/** The name a free part is read under while it is worked. */
const FREE: string = "mechanism";

/**
 * Carry an operated part along its stroke, as one site the hand can hold.
 *
 * The part's frame is its closed form at every second: a jointed part is the
 * prop's site posed at the travel the stroke has reached, and a free one is
 * its target pressed, slid, turned or swung that far. A reach that holds the
 * site therefore follows the same path the drive writes.
 *
 * @param context The performer.
 * @param props The operated part and its mechanism.
 * @param driven The articulation the part rides; none for a free part.
 * @param start The action second the mechanism starts to move, at which a free
 *   swing's hinge is read.
 * @param travel The signed travel at an action second.
 * @returns The context that resolves the site, and the site.
 */
export function prepareMechanismSite(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanGrip.IDrive, "target" | "mechanism">,
  driven: IDriven | undefined,
  start: number,
  travel: (time: number) => number,
): IAutoMovieResult<IMechanismSite, IAutoMovieMotionError, null> {
  if (driven !== undefined && props.target.type === "site") {
    const name: string = props.target.site;
    const reader: IAutoMovieMotionHumanPropReader = context.prop(driven.prop);
    const posed: IAutoMovieMotionHumanPropReader = {
      ...reader,
      prepareSite: (id: string): ReturnType<NonNullable<typeof reader.prepareSite>> =>
        id === name || reader.prepareSite === undefined
          ? (film: number): ReturnType<IDriven["frame"]> =>
              driven.frame(travel(film - context.offset), film)
          : reader.prepareSite(id),
      prepareSites: undefined,
      restsThrough: (): boolean => false,
    };
    return {
      success: true,
      value: {
        context: overlaid(driven.prop, posed),
        target: { type: "site", entity: driven.prop, site: name },
      },
    };
  }
  const place: ReturnType<typeof prepareReferenceFrameAt> =
    prepareReferenceFrameAt(context, { target: props.target });
  const moved: IAutoMovieResult<Carry, IAutoMovieMotionError, null> = carry();
  if (!moved.success) return moved;
  function read(
    film: number,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, IAutoMovieRigidTransform | null> {
    const time: number = film - context.offset;
    const base: ReturnType<typeof place> = place(time);
    return base.success
      ? { ...base, value: (moved.value as Carry)(base.value, travel(time)) }
      : base;
  }
  const resting: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, IAutoMovieRigidTransform | null> =
    read(context.offset + start);
  if (!resting.success) return { ...resting, value: null };
  const frame: IAutoMovieRigidTransform = resting.value;
  return {
    success: true,
    value: {
      context: overlaid(FREE, {
        prop: { subject: FREE, frame, points: { [FREE]: { point: ZERO, normal: UP } } },
        frame: (film: number): IAutoMovieRigidTransform => {
          const shown: ReturnType<typeof read> = read(film);
          return shown.value ?? frame;
        },
        prepareSite: (): typeof read => read,
      }),
      target: { type: "site", entity: FREE, site: FREE },
    },
  };

  function overlaid(
    subject: string,
    reader: IAutoMovieMotionHumanPropReader,
  ): IAutoMovieMotionHumanActionContext {
    return {
      ...context,
      prop: (name: string): IAutoMovieMotionHumanPropReader =>
        name === subject ? reader : context.prop(name),
    };
  }

  /** How a free part's frame moves with its travel. */
  function carry(): IAutoMovieResult<Carry, IAutoMovieMotionError, null> {
    const mechanism: IAutoMovieMotionHumanGrip.IMechanism = props.mechanism;
    switch (mechanism.type) {
      case "press":
        return { success: true, value: along({ x: 0, y: -1, z: 0 }) };
      case "slide":
        return { success: true, value: along(slideAxis(mechanism)) };
      case "turn": {
        const spin: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
          AutoMovieCoreQuaternion.prepareAxisAngle(UP);
        return {
          success: true,
          value: (base, degrees) =>
            AutoMovieCoreRigidTransform.prepareCompose(base)({
              position: ZERO,
              rotation: spin(degrees),
            }),
        };
      }
      case "swing": {
        const line: ReturnType<typeof readSwingLine> =
          readSwingLine(context, mechanism, undefined, start);
        if (!line.success) return line;
        const { point, axis } = line.value;
        const spin: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
          AutoMovieCoreQuaternion.prepareAxisAngle(axis);
        return {
          ...line,
          value: (base, degrees) => {
            const turn: IAutoMovieQuaternion = spin(degrees);
            return {
              position: AutoMovieCoreVector3.add(
                point,
                AutoMovieCoreQuaternion.rotateVector(
                  turn,
                  AutoMovieCoreVector3.subtract(base.position, point),
                ),
              ),
              rotation: AutoMovieCoreQuaternion.multiply(turn, base.rotation),
            };
          },
        };
      }
    }
  }
}

/** Slide a frame along one of its own axes. */
function along(axis: IAutoMovieVector3): Carry {
  return (
    base: IAutoMovieRigidTransform,
    metres: number,
  ): IAutoMovieRigidTransform => ({
    position: AutoMovieCoreVector3.add(
      base.position,
      AutoMovieCoreQuaternion.rotateVector(
        base.rotation,
        AutoMovieCoreVector3.scale(axis, metres),
      ),
    ),
    rotation: base.rotation,
  });
}

/** A free part's frame after a travel. */
type Carry = (
  base: IAutoMovieRigidTransform,
  travel: number,
) => IAutoMovieRigidTransform;

/** An operated part as a site, with the context that knows it. */
interface IMechanismSite {
  context: IAutoMovieMotionHumanActionContext;
  target: IAutoMovieMotionFrameTargetSite & { entity: string };
}
