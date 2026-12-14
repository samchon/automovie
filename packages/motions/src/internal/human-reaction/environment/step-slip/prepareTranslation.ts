import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionFoothold,
  AutoMovieCorePhysicalProp,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../../../partner-contact/withContactWarnings";
import { ZERO } from "../../../reference-frames/ZERO";
import type { ISlideTranslation } from "./ISlideTranslation";
import { prepareParabolas } from "./prepareParabolas";
import { prepareTransverseCurve } from "./prepareTransverseCurve";
import { readSlipKernel } from "./readSlipKernel";
import { velocityRefusal } from "./velocityRefusal";

/** Carry the Engine's moving positions and tangents into a world root curve. */
export function prepareTranslation(
  foothold: AutoMovieCoreMotionFoothold.IFoothold,
  duration: number,
  friction: number,
  root: IAutoMovieVector3,
  entered: IAutoMovieVector3 | undefined,
  offset: number,
): IAutoMovieResult<ISlideTranslation, IAutoMovieMotionError, null> {
  if (entered === undefined) {
    const slide: IAutoMovieResult<(t: number) => IAutoMovieVector3, IAutoMovieMotionError, null> = readSlipKernel(
      AutoMovieCoreMotionFoothold.prepareSlide({
        foothold,
        duration,
        friction,
        velocity: ZERO,
      }),
      offset,
      root,
    );
    if (!slide.success) return slide;
    return {
      ...slide,
      value: prepareParabolas(
        root,
        duration,
        ZERO,
        AutoMovieCoreVector3.subtract(
          slide.value(duration),
          foothold.position,
        ),
      ),
    };
  }

  const { normal }: AutoMovieCoreMotionFoothold.IFoothold = foothold;
  const sine: number = Math.hypot(normal.x, normal.z);
  const tangent: IAutoMovieVector3 = { x: 0, y: -sine, z: normal.y };
  const downhill: IAutoMovieVector3 = {
    x: normal.x / sine * normal.y,
    y: tangent.y,
    z: normal.z / sine * normal.y,
  };
  const across: IAutoMovieVector3 = {
    x: normal.z / sine,
    y: 0,
    z: -normal.x / sine,
  };
  const gradeRate: number = AutoMovieCoreVector3.dot(entered, downhill);
  const alongGrade: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    downhill,
    gradeRate,
  );
  const refinement: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const acrossRate: number = AutoMovieCoreVector3.distance(entered, alongGrade) * duration <= refinement
    ? 0
    : AutoMovieCoreVector3.dot(entered, across);
  const normalDrift: number = Math.abs(AutoMovieCoreVector3.dot(entered, normal)) * duration;
  if (normalDrift > refinement)
    return velocityRefusal(entered, `the entry's normal velocity would leave the plane by ${normalDrift.toFixed(3)} m`, offset, root);
  if (Math.hypot(gradeRate, acrossRate) * duration <= refinement)
    return velocityRefusal(entered, "the displayed entry needs a resolvable tangential speed", offset, root);

  function world(x: number, z: number): IAutoMovieVector3 {
    return AutoMovieCoreVector3.addScaled(
      AutoMovieCoreVector3.scale(downhill, z),
      across,
      x,
    );
  }

  // Use a slope frame so a negligible transverse component takes the Engine's
  // exact straight branch regardless of the world's bearing orientation.
  const slide: IAutoMovieResult<AutoMovieCorePhysicalProp.ISlidePlan, IAutoMovieMotionError, null> = readSlipKernel(
    AutoMovieCorePhysicalProp.slide({
      from: { position: ZERO, rotation: foothold.rotation },
      surface: {
        point: ZERO,
        normal: { x: 0, y: normal.y, z: sine },
        friction,
        resistance: 0,
      },
      velocity: {
        x: acrossRate,
        y: tangent.y * gradeRate,
        z: tangent.z * gradeRate,
      },
      start: 0,
      end: duration,
    }),
    offset,
    root,
  );
  if (!slide.success) return slide;
  const plan: AutoMovieCorePhysicalProp.ISlidePlan = slide.value;
  if (plan.rest < Infinity)
    return withContactWarnings(velocityRefusal(entered, "the Engine's slide comes to permanent rest on this plane", offset + plan.rest, root), slide);
  if (plan.interval !== undefined) {
    const curve: ReturnType<typeof prepareTransverseCurve> = withContactWarnings(
      prepareTransverseCurve(
        plan.interval,
        root,
        duration,
        entered,
        tangent,
        world,
        offset,
      ),
      slide,
    );
    return curve.success
      ? { ...curve, value: { position: curve.value } }
      : curve;
  }
  const delta: IAutoMovieVector3 = displacement(duration);
  return {
    ...slide,
    value: prepareParabolas(
      root,
      duration,
      world(acrossRate, gradeRate),
      delta,
      plan.turn === undefined
        ? undefined
        : {
            time: plan.turn,
            delta: plan.turn === duration ? delta : displacement(plan.turn),
          },
    ),
  };

  function displacement(time: number): IAutoMovieVector3 {
    const point: IAutoMovieVector3 = plan.at(time).transform.position;
    return world(point.x, AutoMovieCoreVector3.dot(point, tangent));
  }
}
