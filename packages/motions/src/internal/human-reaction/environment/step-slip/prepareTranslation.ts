import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionFoothold,
  AutoMovieEnginePhysicalProp,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../reference-frames/ZERO";
import type { ISlideTranslation } from "./ISlideTranslation";
import { planeRefusal } from "./planeRefusal";
import { prepareParabolas } from "./prepareParabolas";
import { prepareTransverseCurve } from "./prepareTransverseCurve";
import { velocityRefusal } from "./velocityRefusal";

/** Carry the Engine's moving positions and tangents into a world root curve. */
export function prepareTranslation(
  foothold: AutoMovieEngineMotionFoothold.IFoothold,
  duration: number,
  friction: number,
  root: IAutoMovieVector3,
  entered: IAutoMovieVector3 | undefined,
): ISlideTranslation {
  if (entered === undefined) {
    const slide: ReturnType<typeof AutoMovieEngineMotionFoothold.prepareSlide> =
      AutoMovieEngineMotionFoothold.prepareSlide({
        foothold,
        duration,
        friction,
        velocity: ZERO,
      });
    if (!slide.success) {
      const finding = slide.errors[0]!;
      throw planeRefusal(finding.fix, finding.value);
    }
    return prepareParabolas(
      root,
      duration,
      ZERO,
      AutoMovieEngineVector3.subtract(slide.value(duration), foothold.position),
    );
  }

  const { normal } = foothold;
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
  const gradeRate: number = AutoMovieEngineVector3.dot(entered, downhill);
  const alongGrade: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    downhill,
    gradeRate,
  );
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const acrossRate: number = AutoMovieEngineVector3.distance(entered, alongGrade) * duration <= refinement
    ? 0
    : AutoMovieEngineVector3.dot(entered, across);
  const normalDrift: number = Math.abs(AutoMovieEngineVector3.dot(entered, normal)) * duration;
  if (normalDrift > refinement)
    throw velocityRefusal(entered, `the entry's normal velocity would leave the plane by ${normalDrift.toFixed(3)} m`);
  if (Math.hypot(gradeRate, acrossRate) * duration <= refinement)
    throw velocityRefusal(entered, "the displayed entry needs a resolvable tangential speed");

  function world(x: number, z: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(downhill, z),
      across,
      x,
    );
  }

  // Use a slope frame so a negligible transverse component takes the Engine's
  // exact straight branch regardless of the world's bearing orientation.
  const slide: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
    AutoMovieEnginePhysicalProp.slide({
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
    });
  if (!slide.success) {
    const finding = slide.errors[0]!;
    throw planeRefusal(finding.fix, finding.value);
  }
  const plan: AutoMovieEnginePhysicalProp.ISlidePlan = slide.value;
  if (plan.rest < Infinity)
    throw velocityRefusal(entered, "the Engine's slide comes to permanent rest on this plane");
  if (plan.interval !== undefined)
    return { position: prepareTransverseCurve(plan.interval, root, duration, entered, tangent, world) };
  const delta: IAutoMovieVector3 = displacement(duration);
  return prepareParabolas(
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
  );

  function displacement(time: number): IAutoMovieVector3 {
    const point: IAutoMovieVector3 = plan.at(time).transform.position;
    return world(point.x, AutoMovieEngineVector3.dot(point, tangent));
  }
}
