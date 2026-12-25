import { coordinateAllowance } from "../least-work/coordinateAllowance";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import type { IAskedLimit } from "./IAskedLimit";
import type { ILeadBorder } from "./ILeadBorder";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { sourceBorder } from "./sourceBorder";
import { sourceFollower } from "./sourceFollower";
import { sourceSwing } from "./sourceSwing";
import { twistBorders } from "./twistBorders";
import { twistPlane } from "./twistPlane";

/**
 * What a ball bounds together: both parts of the swing by its measured border, or without one by
 * a quarter of an ellipse for each pair of bounds, and the twist by the swing.
 *
 * The single ranges stand with the other coordinates. The border and the half-angles are widened
 * by the allowance of angles, so the ellipse lets through what those ranges let through.
 */
export function ballLimits(
  context: IMeasureContext,
  number: number,
): readonly IAskedLimit[] {
  const { rig } = context.staging.bodies[number]!;
  return rig.links.flatMap(({ first, joint }) => {
    if (joint < 0) return [];
    const { id, motion } = rig.rig.joints![joint]!;
    if (motion.type !== "ball") return [];
    const asked: IAskedLimit[] = [];
    const angle: number = coordinateAllowance(rig, first, context.staging.staging.tolerance);
    const swings = [first, first + 1].map((coordinate) => {
      const { least, most } = rig.coordinates[coordinate]!;
      return { coordinate, range: { least: least < 0 ? least - angle : 0, most: most > 0 ? most + angle : 0 } };
    });
    if (motion.border !== undefined)
      asked.push(askLimit(id, "border", 1, "share", (interval) => [askWithin(sourceBorder(context, number, motion, first, angle, interval), -Infinity, 1)]));
    // One part alone is bounded by its own range, so an ellipse needs both.
    else if (
      swings.every(({ range: { least, most } }) => [-least, most].some((
      half,
    ) => half > 0 && half < Infinity))
    )
      asked.push(askLimit(id, "swing", 1, "share", (interval) => [askWithin(sourceSwing(context, number, swings, interval), -Infinity, 1)]));

    const samples = motion.twistBySwing ?? [];
    if (samples.length === 0) return asked;
    const twist: number = first + 2;
    const { least, most } = rig.coordinates[twist]!;
    const borders: readonly ILeadBorder[] = twistBorders(samples);
    for (
      const [of, value, low, high] of
      [["least", least, 0, Infinity], ["most", most, -Infinity, 0]] as const
    )
      asked.push(askLimit(nameCoordinate(rig, twist), `twistBySwing.${of}`, value, "deg", (
        interval,
      ) => [
        askWithin(sourceFollower(context, number, twist, [first, first + 1], borders, (
          [x, y],
        ) => twistPlane(samples, of, x!, y!), interval), low, high, angle),
      ]));
    return asked;
  });
}
