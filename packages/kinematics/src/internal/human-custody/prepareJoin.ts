import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import { gripFrame } from "./gripFrame";
import { gripFreedom } from "./gripFreedom";
import { gripMount } from "./gripMount";
import type { IGripWindow } from "./IGripWindow";

/**
 * Bring a second hand to a prop that another hand of the same performer carries.
 *
 * It meets its place on the prop where the carrying hand then shows it.
 *
 * @param lead The grip that carries the prop.
 * @param grip The grip that the second hand takes.
 * @param start The film second at which the second hand sets out.
 */
export function prepareJoin(
  context: ICustodyAction,
  prop: string,
  lead: IGripWindow,
  grip: IGripWindow,
  start: number,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, rigs, arms, base } = context;
  const { performer, action } = row;
  const { side, local, start: close } = grip;
  const opening: Reader.ISubject | undefined = base(performer, { filmSecond: start });
  const from: Frame | null | undefined = opening && gripFrame(rigs, opening, side);
  if (!from) return motionFailure("motion.custody", "reference", side,
    "a measured opening grip", "The supporting hand has no entry pose.");
  const offset: Frame = Rigid.prepareRelative(lead.local)(local);
  const { share } = Sampling.prepareMinimumJerk();
  const at = (instant: Reader.IInstant) => base(performer, instant);
  arms.push({
    performer, action, side, start, end: close, follows: lead.side, base: at,
    kept: [{ start: close, end: close }],
    terms: ({ filmSecond }) => filmSecond < close ? null
      : { free: gripFreedom(performer, prop, grip, 1), span: null, on: gripMount(performer, prop, lead) },
    freeArm: { arrival: close, release: close, fixed: false, base: at },
    at({ filmSecond }, posed) {
      const carrying = gripFrame(rigs, posed, lead.side);
      if (!carrying) return null;
      const goal: Frame = Rigid.prepareCompose(carrying)(offset);
      const u: number = share((filmSecond - start) / (close - start));
      return { position: V.prepareLerp(from.position, goal.position)(u),
        rotation: Q.prepareSlerp(from.rotation, goal.rotation)(u) };
    },
  });
  return { success: true, value: null };
}
