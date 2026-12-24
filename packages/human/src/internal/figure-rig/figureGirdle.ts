import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import type { IFigureGirdle } from "./IFigureGirdle";
import type { IHumanFigure } from "./IHumanFigure";
import { NO_MASS } from "./NO_MASS";
import { armBall } from "./armBall";
import { clinicalDirection } from "./clinicalDirection";
import { figurePart } from "./figurePart";
import { girdleRows } from "./girdleRows";

/**
 * The girdle of a shoulder: a part that turns at the breastbone as far as the raised arm takes
 * it along.
 *
 * It follows the same law as the drawn skin, settled for this body: its joints were measured with
 * raised arms, so the girdle turns no further below that raise. A body that states no such law has
 * no girdle, and its arm hangs on the chest.
 */
export function figureGirdle(
  { solids, joints, segments, follows }: Pick<IHumanFigure, "solids" | "joints" | "segments" | "follows">,
  side: "left" | "right",
): IFigureGirdle | null {
  const arm = `${side}UpperArm` as const;
  const follow = follows.find(({ of }) => of === arm);
  const place = follow && joints.find(({ bone }) => bone === follow.bone);
  const range = follow &&
    AutoMovieHumanDefaultHumanoidRom[follow.bone]?.[follow.axis];
  if (!follow || !place || !range) return null;
  const { bone: id, axis } = follow;
  const parent: string = figurePart(solids, arm).carrier.parent!;
  const { origin } = solids.find(
    ({ carrier }) => carrier.bone === parent,
  )!.carrier;
  const [x, y, z] = place.position;
  return {
    carries: arm,
    link: { id, mass: segments && NO_MASS, solids: [] },
    joint: {
      id,
      parent,
      child: id,
      frame: {
        position: V.subtract({ x, y, z }, origin),
        rotation: Q.identity(),
      },
      motion: {
        type: "axes",
        axes: [
          {
            id: axis,
            motion: "turn",
            range: { least: range.min, most: range.max },
            rest: 0,
            direction: clinicalDirection(
              id,
              axis,
              AutoMovieGeometryHumanoidJointAxes[id] ?? AutoMovieGeometryDefaultJointAxes,
            ),
          },
        ],
      },
    },
    coupling: {
      type: "swing",
      id: `${id}.follows`,
      ball: arm,
      follower: { of: id, axis },
      rows: girdleRows(follow),
      from: V.normalize(
        Q.rotateVector(Q.inverse(armBall(side).rotation), follow.from),
      ),
    },
  };
}
