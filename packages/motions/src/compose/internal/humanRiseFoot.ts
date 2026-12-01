import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";

/*
 * A rise onto the toes: both feet turn about their toes' joints, which stay
 * where they stand with the toes flat, so each heel and ankle rises and the
 * body with them. A law that needs height it cannot lean for (a kiss on a
 * forehead, a reach for a shelf) raises its root by `lift` and adds `legs`.
 *
 * The heel's angle is the foot's pitch about the joint, degrees; the ankle
 * rises by the joint-to-ankle lever's turn, about 7 cm at 35 degrees on an
 * average foot (74 mm measured on the average polygon man, whose ankle stands
 * 129 mm behind the toes' joint).
 */

/*
 * A foot with its heel raised about its toes' joint.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter flat: The foot as it stands flat.
 * Returns: The reader of the raised foot's placement from the heel's raise,
 * degrees.
 */
export function prepareHumanRiseFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  flat: IAutoMovieMotionHumanFoot.IPlacement,
): (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const joint: IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")(flat);
  const heading: number = humanFootHeading(flat.rotation);
  return (degrees: number): IAutoMovieMotionHumanFoot.IPlacement =>
    humanFootPivot(
      body,
      side,
      { type: "socket", socket: "mtp" },
      joint,
      heading,
      -degrees,
    );
}
