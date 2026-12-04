import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanArmTargetTarget,
} from "../../compose/internal/prepareHumanArmTargetTarget";
import type {
  IHumanHandTargetEmitter as ITargetEmitter,
} from "./IHumanHandTargetEmitter";
import type {
  IHumanHandTargetPosture as IPosture,
} from "./IHumanHandTargetPosture";
import {
  prepareAssembleHumanHandTarget,
} from "./prepareAssembleHumanHandTarget";
import { prepareHumanHandTargetFrame } from "../../posture/internal/prepareHumanHandTargetFrame";

/*
 * Prepare fixed side/surface/shape/normal/options for one unchanged body.
 * Preparation builds the fixed geometry. Each requested point and posture
 * still receives its actual preset or numerical bend decision.
 *
 * States fixed versus varying dependencies and fresh rotation output. Surface
 * offset and explicit-forward alignment are independent of the target point
 * and trunk posture; their rotated offset translates rigidly, while an absent
 * forward still reads each current heading and every default bend uses the
 * current wrist/posture. One plan closure owns private fixed geometry and
 * calls the same oriented/target owners as the cold path; HumanHand/Bend keep
 * their original formulas. Captures original option values without modifying
 * defaults, retains ALONG and actual Bend.solve/preset fallback, and never
 * caches a bend, distance, target point or fit answer. Explicit-forward
 * consumers align once and rotate their local wrist offset at most once;
 * absent-forward consumers still align per current heading. Every numerical
 * bend retains its original bounded cost, with no measured speedup claim.
 * Fixed body surface/shape, normal and explicit forward prove geometric
 * equivalence for this plan; options and offset/rotation snapshots are
 * private, and changed body/geometry requires another preparation. The plan
 * owns one body reference and constant-size private option/offset/rotation
 * data until release; returned rotations are fresh copies and points are
 * borrowed as before, without a query/result history or external handle.
 */
export function prepareHumanHandTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placeNormal: IAutoMovieVector3,
  options: IAutoMovieMotionHumanTarget.IHand = {},
): (
  posture: IPosture,
  point: IAutoMovieVector3,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const fixed: IAutoMovieMotionHumanTarget.IHand = structuredClone(options);
  const frame: ReturnType<typeof prepareHumanHandTargetFrame> = prepareHumanHandTargetFrame(
    body,
    side,
    placeNormal,
    fixed,
  );
  const emit: ITargetEmitter = prepareHumanArmTargetTarget(
    body,
    side,
    fixed.surface ?? "palm",
    fixed.shape ?? "relaxed",
  );
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(
      body,
      side,
      fixed,
      fixed.surface ?? "palm",
      fixed.shape ?? "relaxed",
      emit,
    );
  return (
    posture: IPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const current: ReturnType<ReturnType<typeof prepareHumanHandTargetFrame>> =
      frame(posture);
    return assemble(
      posture,
      point,
      current.rotation,
      (): IAutoMovieVector3 => current.place(point).point,
    );
  };
}
