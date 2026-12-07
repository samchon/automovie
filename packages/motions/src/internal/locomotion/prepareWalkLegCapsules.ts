import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";
import type { IWalkLegCapsulesCapsule } from "./IWalkLegCapsulesCapsule";
import type { IWalkLegCapsulesPair } from "./IWalkLegCapsulesPair";
import type { IWalkLegCapsulesPrepared } from "./IWalkLegCapsulesPrepared";
import type { IWalkLegCapsulesSegment } from "./IWalkLegCapsulesSegment";
import { PREPARE_WALK_LEG_CAPSULES_LEFT as LEFT } from "./PREPARE_WALK_LEG_CAPSULES_LEFT";
import { PREPARE_WALK_LEG_CAPSULES_RIGHT as RIGHT } from "./PREPARE_WALK_LEG_CAPSULES_RIGHT";
import { prepareWalkLegCapsulesReadable as readable } from "./prepareWalkLegCapsulesReadable";
import { prepareWalkLegCapsulesSegment as segment } from "./prepareWalkLegCapsulesSegment";

/**
 * Prepare one body's leg-collider geometry for a clearance search.
 * @param body The body, whose rest joints and profile stay fixed while the
 * preparation is used.
 * @returns The capsules, the two legs' segments and the readable pairs.
 */
export function prepareWalkLegCapsules(
  body: IAutoMovieMotionHumanBody,
): IWalkLegCapsulesPrepared {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const left: readonly IWalkLegCapsulesSegment[] = LEFT.map(
    (bones: IBones): IWalkLegCapsulesSegment => segment(body, model, bones),
  );
  const right: readonly IWalkLegCapsulesSegment[] = RIGHT.map(
    (bones: IBones): IWalkLegCapsulesSegment => segment(body, model, bones),
  );
  const capsules: (IWalkLegCapsulesCapsule | undefined)[] = [];
  for (const { index, capsule } of [...left, ...right])
    if (capsule !== undefined) capsules[index] = capsule;
  return {
    model,
    capsules,
    left: {
      segments: left,
      toes: AutoMovieEngineVector3.subtract(
        body.rest[AutoMovieEngineBoneIndex.leftToes]!,
        body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
      ),
    },
    right: {
      segments: right,
      toes: AutoMovieEngineVector3.subtract(
        body.rest[AutoMovieEngineBoneIndex.rightToes]!,
        body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
      ),
    },
    // Each pair of a left and a right leg part, read both ways.
    pairs: left.map(
      ({ part: i }: IWalkLegCapsulesSegment): IWalkLegCapsulesPair[] =>
        right.map(
          ({ part: j }: IWalkLegCapsulesSegment): IWalkLegCapsulesPair =>
            i === undefined || j === undefined
              ? { left: undefined, right: undefined }
              : { left: readable(model, i, j), right: readable(model, j, i) },
        ),
    ),
  };
}
