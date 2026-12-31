import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGirdleLaw } from "../figure-rig/IGirdleLaw";
import { encloseRange } from "../figure-rig/encloseRange";
import { readSwingRows } from "../figure-rig/readSwingRows";
import { shoulderBall } from "../figure-rig/shoulderBall";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IClinicalFrame } from "./IClinicalFrame";

/**
 * State the shoulder of a drawn skin as the ball that the figure of a person has.
 *
 * Both balls count from the hanging arm, about the way to the elbow and the axis that raises the
 * arm forward. So the border and the ranges of the figure hold here too, and only the directions
 * are carried from its frame into that of the skin. The arm rests where the skin was bound.
 *
 * @param girdle What the arm takes along, or `null` for an arm that takes nothing.
 */
export function stateSkinArm(
  side: "left" | "right",
  limits: Pick<IHumanJointLimits, "twist" | "stated">,
  girdle: IGirdleLaw | null,
  { bound, directionOf }: Pick<IClinicalFrame, "bound" | "directionOf">,
  border: IAutoMovieRigJointBall.IBorder,
): ISkinArm {
  const ball: IAutoMovieRigJointBall = shoulderBall(side, limits, girdle, border);
  // The clinical twist of a left arm turns against the way to the elbow.
  const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    directionOf("twist"),
    side === "left" ? -1 : 1,
  );
  const across: IAutoMovieVector3 = directionOf("flexion");
  const third: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, across);
  const carry = (way: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.scale(axis, AutoMovieGeometryVector3.dot(way, ball.axis)),
        across,
        AutoMovieGeometryVector3.dot(way, ball.side),
      ),
      third,
      AutoMovieGeometryVector3.dot(way, AutoMovieGeometryVector3.cross(ball.axis, ball.side)),
    );

  const twist: number = AutoMovieGeometryMath.degrees(half(AutoMovieGeometryVector3.dot(axis, bound), bound.w));
  const swing: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    bound,
    AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(twist)),
  );
  const { x, y, z, w } = swing;
  const size: number = AutoMovieGeometryMath.hypot(x, y, z);
  // Below this the swing is rounding and has no direction. Its vector is then twice its own.
  const grow: number = size > 1e-12 ? half(size, w) / size : 2;
  const vector: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({ x, y, z }, AutoMovieGeometryMath.degrees(grow));
  const [forward, aside]: readonly [number, number] = [
    AutoMovieGeometryVector3.dot(vector, across),
    AutoMovieGeometryVector3.dot(vector, third),
  ];
  const from: IAutoMovieVector3 | null = girdle && carry(girdle.coupling.from);
  const way: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(swing, axis);
  return {
    ball: {
      ...ball,
      axis,
      side: across,
      x: { ...ball.x, range: ball.x.range && encloseRange(ball.x.range, forward), rest: forward },
      y: { ...ball.y, range: ball.y.range && encloseRange(ball.y.range, aside), rest: aside },
      twist: {
        ...ball.twist,
        range: ball.twist.range && encloseRange(ball.twist.range, twist),
        rest: twist,
      },
      ...(ball.border && {
        border: { ...ball.border, pole: carry(ball.border.pole), from: carry(ball.border.from) },
      }),
    },
    from,
    taken: girdle && from
      ? readSwingRows(
          girdle.coupling.rows,
          AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(from, way)), AutoMovieGeometryVector3.dot(from, way))),
        )
      : 0,
  };
}

/** The shoulder of a skin with what it does to its girdle. */
interface ISkinArm {
  readonly ball: IAutoMovieRigJointBall;

  /** Direction in the frame of the ball from which the raise counts, or `null` without a girdle. */
  readonly from: IAutoMovieVector3 | null;

  /** Turn of the girdle that the arm takes along at rest, degrees. */
  readonly taken: number;
}

/** The angle of a turn from the sine and the cosine of its half, radians from minus to plus pi. */
function half(sine: number, cosine: number): number {
  return cosine < 0
    ? 2 * AutoMovieGeometryMath.atan2(0 - sine, 0 - cosine)
    : 2 * AutoMovieGeometryMath.atan2(sine, cosine);
}
