import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Place a knee and an ankle so that a point on the front of the shin is at a place.
 *
 * The hip, the knee and the point close a triangle, and the leg may turn about the
 * line from the hip to the place. It turns until the front of the shin faces along
 * the wanted direction as nearly as it can. A place out of reach is approached on
 * a straight line.
 *
 * @param props.along Metres of the point from the knee along the shin.
 * @param props.ahead Metres of the point in front of the shin's axis.
 * @param props.facing The direction that the front of the shin is to face, unit.
 * @param props.knee Where the knee is now, which decides a turn that the direction leaves open.
 * @returns The ankle, and the direction in which the knee bends off that line.
 */
export function leanShin(props: {
  hip: IAutoMovieVector3; place: IAutoMovieVector3; thigh: number; shin: number; along: number; ahead: number;
  facing: IAutoMovieVector3; knee: IAutoMovieVector3;
}): { ankle: IAutoMovieVector3; bend: IAutoMovieVector3 } {
  const { hip, place, thigh, shin, along, ahead, facing, knee } = props;
  const way: IAutoMovieVector3 = V.subtract(place, hip);
  const d: IAutoMovieVector3 = V.normalize(way);
  const { lift, bend: inner } = Triangle.prepareSolveTwoBoneIK(thigh, Math.hypot(along, ahead))(V.length(way));
  // Angles in the plane of the leg count from the line to the place towards the bend.
  const hipAngle: number = lift * Q.DEG2RAD;
  const lineAngle: number = hipAngle - (180 - inner) * Q.DEG2RAD;
  const shinAngle: number = lineAngle - Math.atan2(ahead, along);
  function across(direction: IAutoMovieVector3): IAutoMovieVector3 {
    return V.addScaled(direction, d, -V.dot(direction, d));
  }
  // The front of the shin leans off the line by the cosine of the shin's own angle.
  const wanted: IAutoMovieVector3 = V.scale(across(facing), Math.sign(Math.cos(shinAngle)));
  const bend: IAutoMovieVector3 = V.normalize(V.length(wanted) > 0 ? wanted : across(V.subtract(knee, hip)));
  function step(from: IAutoMovieVector3, length: number, angle: number): IAutoMovieVector3 {
    return V.addScaled(V.addScaled(from, d, length * Math.cos(angle)), bend, length * Math.sin(angle));
  }
  return { ankle: step(step(hip, thigh, hipAngle), shin, shinAngle), bend };
}
