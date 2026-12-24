import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type {
  AutoMovieClinicalAxis,
  IAutoMovieRigCouplingSwing,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import type { IFigureGirdle } from "./IFigureGirdle";
import type { IHumanFigure } from "./IHumanFigure";
import { NO_MASS } from "./NO_MASS";
import { armBall } from "./armBall";
import { clinicalDirection } from "./clinicalDirection";
import { figurePart } from "./figurePart";
import { girdleRows } from "./girdleRows";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

/**
 * The girdle of a shoulder: a part that turns at the breastbone as far as the raised arm takes
 * it along, and beside that rises, falls and goes ahead and back on its own.
 *
 * `abductionFollows` goes with the arm, `abduction` is the free raise about the same axis, and
 * `flexion` goes ahead. Both free ones rest at 0, so a figure that states none of them stands as
 * the raised arm alone has it.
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
  const led: string = `${axis}Follows`;
  const directionOf = (name: AutoMovieClinicalAxis): IAutoMovieVector3 =>
    clinicalDirection(
      id,
      name,
      AutoMovieHumanoidJointAxes[id] ?? AutoMovieGeometryDefaultJointAxes,
    );
  const rows: readonly IAutoMovieRigCouplingSwing.IRow[] = girdleRows(follow);
  /** The way that the arm takes it. */
  const taken: IAutoMovieRigRange = {
    least: Math.min(...rows.map(({ follower }) => follower)),
    most: Math.max(...rows.map(({ follower }) => follower)),
  };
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
          { id: led, motion: "turn", range: taken, rest: 0, direction: directionOf(axis) },
          {
            id: axis,
            motion: "turn",
            // Alone it may take back what the arm has raised. The sum of both holds the whole.
            range: { least: RAISE.least - taken.most, most: RAISE.most - taken.least },
            rest: 0,
            direction: directionOf(axis),
          },
          { id: "flexion", motion: "turn", range: AHEAD, rest: 0, direction: directionOf("flexion") },
        ],
      },
    },
    coupling: {
      type: "swing",
      id: `${id}.follows`,
      ball: arm,
      follower: { of: id, axis: led },
      rows,
      from: V.normalize(
        Q.rotateVector(Q.inverse(armBall(side).rotation), follow.from),
      ),
    },
    whole: {
      type: "sum",
      id: `${id}.raise`,
      terms: [
        { coordinate: { of: id, axis: led }, factor: 1 },
        { coordinate: { of: id, axis }, factor: 1 },
      ],
      range: RAISE,
    },
  };
}

/**
 * How far a girdle rises and falls from where it hangs, degrees, whether the arm takes it along or
 * not. ASSUMED: no source with a measured shrug was found, and the studies of the raised arm
 * measured none.
 */
const RAISE: IAutoMovieRigRange = { least: -10, most: 45 };

/** How far it goes ahead and back, degrees. ASSUMED like the raise, and probably too little. */
const AHEAD: IAutoMovieRigRange = { least: -15, most: 15 };
