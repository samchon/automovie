import { AutoMovieArchetypeLadder } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { need } from "../feature/need";

export namespace climbCaseLadder {
  export type IInput = Omit<AutoMovieArchetypeLadder.IParams, "location" | "id" | "kind" | "rungs" | "spacing"> & {
    seed?: number;
  };
}

/*
 * A fixed ladder as a fixture prop: the ladder archetype's ten round rungs
 * `rung1` upward at 0.3 m (OSHA 1910.23(b)(2)) between its two rails, with
 * their solids for the climber's hands to close on. Its rungs stand 0.35 m
 * ahead of the origin along `+Z`, and it is turned to be climbed facing `+Z`.
 */
export function climbCaseLadder(input?: climbCaseLadder.IInput): IAutoMovieMotionPerformance.IProp {
  const { seed, ...rest } = need(input, "Climb ladder case needs ladder width, rung diameter and mass.");
  const location = {
    file: "packages/motions/src/executable/cases/internal/climbCaseLadder.ts",
    line: 22,
    column: 3,
  };
  return AutoMovieMotionHumanObject.prop({
    id: "ladder",
    location,
    subject: AutoMovieArchetypeLadder.create({
      ...rest,
      id: "ladder",
      kind: "fixed",
      rungs: 10,
      spacing: 0.3,
      location,
    }, seed),
    frame: {
      position: { x: 0, y: 0, z: 0.35 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
    },
    fixed: true,
  });
}
