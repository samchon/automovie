import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { IFigureGirdle } from "./IFigureGirdle";
import type { IGirdleLaw } from "./IGirdleLaw";
import type { IHumanFigure } from "./IHumanFigure";
import { NO_MASS } from "./NO_MASS";
import { figurePart } from "./figurePart";
import { girdleLaw } from "./girdleLaw";

/**
 * The girdle of a shoulder: a part that turns at the breastbone as far as the raised arm takes
 * it along, and beside that rises, falls and goes ahead and back on its own.
 *
 * It follows the same law as the drawn skin, settled for this body: its joints were measured with
 * raised arms, so the girdle turns no further below that raise. A body that states no such law has
 * no girdle, and its arm hangs on the chest.
 */
export function figureGirdle(
  { solids, joints, segments, follows, limits }: Pick<IHumanFigure, "solids" | "joints" | "segments" | "follows" | "limits">,
  side: "left" | "right",
): IFigureGirdle | null {
  const arm = `${side}UpperArm` as const;
  const follow = follows.find(({ of }) => of === arm);
  const place = follow && joints.find(({ bone }) => bone === follow.bone);
  const range = follow && limits[follow.bone];
  if (!follow || !place || !range?.[follow.axis]) return null;
  const { bone: id } = follow;
  const law: IGirdleLaw = girdleLaw(follow, side, range);
  const parent: string = figurePart(solids, arm).carrier.parent!;
  const { origin } = solids.find(
    ({ carrier }) => carrier.bone === parent,
  )!.carrier;
  const [x, y, z] = place.position;
  return {
    ...law,
    carries: arm,
    link: { id, mass: segments && NO_MASS, solids: [] },
    joint: {
      id,
      parent,
      child: id,
      frame: {
        position: AutoMovieGeometryVector3.subtract({ x, y, z }, origin),
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
      motion: { type: "axes", axes: law.axes },
    },
  };
}
