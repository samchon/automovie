import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuditLimits } from "../../audit/internal/AutoMovieMotionHumanAuditLimits";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import type { IJumpLandingLanding } from "./jumpLanding";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * Set an angular target for the physical solve and admit the handed-back
 * airborne endpoint against the planned planted footprints.
 * Parameter body: The body used to place the sole contact landmarks.
 * Parameter landed: The landing's world footprints and touchdown root.
 * Parameter centre: The planned touchdown COM in world metres.
 * Parameter headingChange: Signed degrees from flight heading to landing heading.
 * Parameter subject: The performer, for a located refusal.
 * Returns: The terminal target and its check on the returned rotation.
 */
export function prepareJumpTouchdownRotation(
  body: IAutoMovieMotionHumanBody,
  landed: IJumpLandingLanding,
  centre: IAutoMovieVector3,
  headingChange: number,
  subject: string,
): IAutoMovieMotionHumanFlight.ITouchdown {
  const turn: IAutoMovieQuaternion = humanFrameTurn(headingChange);
  let radius: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(centre, landed.touched),
  );
  for (const point of ["heel", "ball", "toe"] as const) {
    radius = Math.max(
      radius,
      soleRadius(
        centre,
        landed.feet.left,
        humanFootOffset(body, "left", point),
      ),
    );
    radius = Math.max(
      radius,
      soleRadius(
        centre,
        landed.feet.right,
        humanFootOffset(body, "right", point),
      ),
    );
  }

  const limit: number = AutoMovieMotionHumanAuditLimits.jump;
  const angularTolerance: number =
    (2 * Math.asin(Math.min(1, limit / (4 * radius)))) / Math.sqrt(3);
  return {
    turnedLanding: headingChange !== 0,
    angularTolerance,
    check: (actual: IAutoMovieHumanPostureRotation): void => {
      const angle: number = AutoMovieEngineQuaternion.angle(actual.turn, turn);
      const pivotDelta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        actual.about,
        centre,
      );
      const pivotDrift: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          pivotDelta,
          AutoMovieEngineQuaternion.rotateVector(actual.turn, pivotDelta),
        ),
      );
      const displacement: number =
        pivotDrift + 2 * radius * Math.sin(angle / 2);
      if (displacement > limit)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "turns",
          value: displacement,
          reason:
            "the flight's terminal rotation cannot meet its planted landing within the continuity limit",
          fix: "choose a compatible flight and landing outcome",
          performer: subject,
          act: "jump",
        });
    },
  };
}

/*
 * How far a planted foot's point lies from the centre, metres.
 */
function soleRadius(
  centre: IAutoMovieVector3,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  offset: IAutoMovieVector3,
): number {
  return AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      centre,
      AutoMovieEngineVector3.add(
        foot.ankle,
        AutoMovieEngineQuaternion.rotateVector(foot.rotation, offset),
      ),
    ),
  );
}

/*
 * Geometry and read-back for a planted touchdown on the native jump's clock.
 */
