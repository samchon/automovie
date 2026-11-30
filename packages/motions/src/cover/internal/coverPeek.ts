import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCover,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { coverWall } from "./coverWall";

/*
 * A quick peek past a wall's end: from the standing entry the body above the
 * hips tilts over the planted feet until the head crosses the plane through
 * the face's end by the exposure, the head turned along the hidden side; it
 * holds for a look and tilts back.
 *
 * Doctrine exposes only as much of the head as observation needs (FM 3-06.11,
 * 2002, ch. 3, "Movement around corners"), and trainers time the peek to be
 * well under a second, inside an opponent's reaction lag of 1 to 1.5 s
 * (Police1, "Peering around corners while clearing a building"). The tilt out
 * and back are free movements of the head over its travel, timed by the
 * body (`IAutoMovieMotionHumanPhases.ITransport`), and the hold is the
 * parameter's.
 *
 * The tilt is rigid about the hip joints (`share: "hips"`), so the head moves
 * `h·sin(angle)` sideways for a head `h` above the hips: the angle is the
 * asin of the needed shift over that height. The trunk owner keeps the legs
 * on their plants and refuses an angle the hips cannot take.
 * Parameter context: The action's context, standing beside the wall.
 * Parameter p: The peek.
 * Returns: The peek's act, ending in the entry stance.
 * Refuses (affordance, `side`) when a foot or the head is already past the
 * end, and (reach, `exposure`) when the shift exceeds the head's height above
 * the hips; the trunk owner refuses (parameter, `angle`) a tilt beyond the
 * hips' range.
 */
export function coverPeek(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCover.IParams>,
  p: IAutoMovieMotionHumanCover.IPeek,
): IAutoMovieMotionHumanAuthoring.IAct {
  const face: coverWall.IFace = coverWall.read(context, p.wall, p.face);
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    face.axis,
    p.side === "left" ? -1 : 1,
  );
  const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    face.center,
    AutoMovieEngineVector3.scale(out, face.half),
  );
  function entered(link: string): IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link },
      seconds: 0,
    });
  }
  function past(point: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, end),
      out,
    );
  }
  for (const toes of ["leftToes", "rightToes"])
    if (past(entered(toes).position) >= 0)
      throw coverWall.refusal(
        "side",
        p.side,
        "a foot is already past the wall's end",
      );
  const exposure: number = p.exposure ?? EXPOSURE;
  const head: IAutoMovieVector3 = entered("head").position;
  // The tilt turns about the line through the hip joints, the thighs' origins.
  const hips: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    entered("leftUpperLeg").position,
    entered("rightUpperLeg").position,
    0.5,
  );
  const shift: number = exposure - past(head);
  if (shift <= 0)
    throw coverWall.refusal(
      "side",
      p.side,
      "the head is already past the wall's end",
    );
  const height: number = head.y - hips.y;
  if (shift >= height)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "exposure",
      value: exposure,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: exposure - shift + height,
        unit: "m",
        open: "maximum",
      },
      reason: "the head cannot tilt that far past the wall's end from here",
      fix: "stand nearer the end or ask less exposure",
    });

  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "out",
          length: { type: "transport", reach: shift },
          event: false,
        },
        { name: "peekOut", length: p.hold ?? HOLD },
        { name: "peekBack", length: { type: "transport", reach: shift } },
      ],
    });
  // The tilt points along the out direction from the hips; the gaze looks
  // behind the face from the end, at the head's height.
  const along: IAutoMovieMotionFrameTarget = world(
    AutoMovieEngineVector3.add(hips, out),
  );
  const hidden: IAutoMovieMotionFrameTarget = world(
    AutoMovieEngineVector3.add(
      { ...end, y: head.y },
      AutoMovieEngineVector3.scale(face.normal, -LOOK),
    ),
  );
  return {
    phases,
    // The entry stance held still: a peek lasts about a second, too short for
    // the quiet stand's settling and sway, and the feet stay where they were.
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        from: "out",
        to: "end",
        rise: phases.at("peekOut") - phases.at("out"),
        fall: phases.at("end") - phases.at("peekBack"),
        toward: { type: "target", target: along },
        angle: (Math.asin(shift / height) * 180) / Math.PI,
        share: "hips",
      }),
      AutoMovieMotionHumanLook.at(context, {
        phases,
        from: "out",
        to: "end",
        target: hidden,
        recruit: "head",
        track: "frozen",
      }),
    ],
  };
}

/*
 * The peek's instants.
 */
type Instant = "start" | "out" | "peekOut" | "peekBack" | "end";

/*
 * A fixed world frame at a point.
 */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/*
 * How far the head crosses the end's plane by default, metres
 * (`IAutoMovieMotionHumanCover.IPeek.exposure`). Provisional: one eye past
 * the corner; missing a measured head exposure of a trained quick peek.
 */
const EXPOSURE: number = 0.12;

/*
 * Seconds the head holds out by default (`IAutoMovieMotionHumanCover.IPeek.hold`):
 * one fixation of scene perception, a mean of about 330 ms (Rayner 1998,
 * Psychol Bull 124:372, table 1), so the whole peek stays well under a second.
 */
const HOLD: number = 0.33;

/*
 * How far behind the face the gaze is aimed, metres: any point on the hidden
 * side's line gives the same head turn, so one metre is a direction only.
 */
const LOOK: number = 1;
