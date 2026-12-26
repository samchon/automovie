import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedLink,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IJointStretch } from "./IJointStretch";
import type { IRequirement } from "./IRequirement";
import { borderFaults } from "./borderFaults";
import { coordinateAllowance } from "./coordinateAllowance";
import { coordinateName } from "./coordinateName";
import { limitOf } from "./limitOf";
import type { prepareJoints } from "./prepareJoints";
import { swingFaults } from "./swingFaults";
import { testJoints } from "./testJoints";
import { twistFaults } from "./twistFaults";

/**
 * List what the balls of a body's rig bound together: both swings by a measured border, or
 * without one by an ellipse, and the twist by the swing.
 *
 * The range of each coordinate alone stands with the other ones, so an ellipse needs a finite
 * half-angle of both swings. Where one swing leaves its own range, that range names the miss
 * and opens that swing alone, and the ellipse is neither met nor missed. A measured border is
 * drawn beside the ranges, so each of them names its own miss. These bounds have the allowance
 * of the ranges.
 *
 * @param joints Cuts the coordinates of the body.
 */
export function ballRequirements(
  { staging }: AutoMovieKinematicsBaseChecking.IProps,
  body: number,
  interval: IAutoMovieMotionInterval,
  joints: ReturnType<typeof prepareJoints>,
): IRequirement[] {
  const { id, rig } = staging.bodies[body]!;
  const { time } = staging.staging.tolerance;
  return rig.links.flatMap((
    { first, joint }: IAutoMovieResolvedLink,
  ): IRequirement[] => {
    if (joint < 0) return [];
    const { id: name, motion } = rig.rig.joints![joint]!;
    if (motion.type !== "ball") return [];
    const list: IRequirement[] = [];
    const add = (
      part: string,
      field: string,
      limit: number,
      unit: AutoMovieStagingUnit,
      order: readonly number[],
      test: (stretch: IJointStretch) => readonly IFault[],
    ): void => {
      list.push({
        of: limitOf(id, part, field, limit, unit), statement: -1, bodies: [body], interval, anchors: [],
        reads: [{ body, root: false, coordinates: Int32Array.from(order) }],
        test: (asked, kept): IFaults => testJoints(joints(order, asked), kept, test),
      });
    };
    const past = (coordinate: number): number => coordinateAllowance(rig, coordinate, staging.staging.tolerance);
    const rangeOf = (coordinate: number): IAutoMovieRigRange => {
      const { least, most } = rig.coordinates[coordinate]!;
      return { least, most };
    };
    const ranges: readonly [IAutoMovieRigRange, IAutoMovieRigRange] = [rangeOf(first), rangeOf(first + 1)];
    if (motion.border !== undefined)
      add(name, "border", 1, "share", [first, first + 1], (one) => borderFaults(motion, one, past(first)));
    else if (
      ranges.every(({ least, most }: IAutoMovieRigRange): boolean => [-least, most].some((
      half: number,
    ): boolean => half > 0 && half < Infinity))
    )
      add(name, "swing", 1, "share", [first, first + 1], (one) => swingFaults(one, { ranges, allowance: past(first), shortest: time }));

    const samples = motion.twistBySwing ?? [];
    if (samples.length === 0) return list;
    const twist: number = first + 2;
    const { least, most, unit } = rig.coordinates[twist]!;
    const tolerance: number = past(twist);
    for (
      const [side, limit, low, high] of
      [["least", least, 0, Infinity], ["most", most, -Infinity, 0]] as const
    )
      add(coordinateName(rig, twist), `twistBySwing.${side}`, limit, unit, [first, first + 1, twist], (one) =>
        twistFaults(one, samples, side, { least: low, most: high, tolerance, scale: tolerance, unit }));
    return list;
  });
}
