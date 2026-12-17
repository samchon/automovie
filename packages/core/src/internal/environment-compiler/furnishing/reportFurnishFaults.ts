import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IFurnishBox } from "./IFurnishBox";
import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import { boundFurnishArea } from "./boundFurnishArea";
import { fillsFurnishBox } from "./fillsFurnishBox";
import { findClearFurnishOrigin } from "./findClearFurnishOrigin";
import { findFurnishFaults } from "./findFurnishFaults";

/**
 * Report what a piece meets where it stands.
 *
 * A piece that states its own origin learns where it may go, as
 * `claimFurnishingRect` of automovie `aae68a6b2c` (`room-furnishing`) tells it:
 * the range of each coordinate that leaves a rectangular room, and otherwise the
 * nearest clear origin. As there, a finding on a stated origin names the field
 * the author wrote it in, such as `overrides.<role>` and `overrides.<role>.x`.
 *
 * @param placed The piece.
 * @param others The pieces that stand already.
 * @param floor The room's floor.
 * @param stated Where the content states the piece's parts, whether it states
 *   the origin itself, and the author's field for that origin.
 * @param report Takes the findings.
 */
export function reportFurnishFaults(
  placed: IFurnishPlaced,
  others: readonly IFurnishPlaced[],
  floor: IFurnishFloor,
  stated: {
    path: (part: string) => string;
    origin: boolean;
    axis?: string;
  },
  report: (finding: IEnvironmentFinding) => void,
): void {
  let fix: string | null = null;
  for (const { part, value, reason } of findFurnishFaults(
    placed,
    others,
    floor,
  )) {
    if (
      stated.origin &&
      part === "relation" &&
      value < 0 &&
      floor.rings.length === 1 &&
      fillsFurnishBox(floor.rings)
    ) {
      leave(reason);
      continue;
    }
    fix ??= stated.origin ? advise() : "move one of them or take a larger room";
    const path: string = stated.path(part);
    report({
      kind: "site",
      axis:
        part === "relation" && stated.axis !== undefined ? stated.axis : path,
      path,
      value,
      reason,
      fix,
    });
  }

  /** The origins that keep the box in a rectangular room. */
  function leave(reason: string): void {
    const room: IFurnishBox = boundFurnishArea(floor.rings[0]!);
    const box: IFurnishBox = boundFurnishArea(placed.area);
    const { x, z } = placed.frame.translation;
    const ranges = [
      {
        name: "x",
        value: x,
        minimum: x + room.minX - box.minX,
        maximum: x + room.maxX - box.maxX,
      },
      {
        name: "z",
        value: z,
        minimum: z + room.minZ - box.minZ,
        maximum: z + room.maxZ - box.maxZ,
      },
    ];
    const fits: boolean = ranges.every(
      ({ minimum, maximum }): boolean => maximum >= minimum - ENVIRONMENT_TOUCH,
    );
    for (const { name, value, minimum, maximum } of ranges)
      if (
        value < minimum - ENVIRONMENT_TOUCH ||
        value > maximum + ENVIRONMENT_TOUCH
      )
        report({
          kind: "site",
          axis:
            stated.axis === undefined
              ? `${stated.path("relation")}.at.${name}`
              : `${stated.axis}.${name}`,
          path: `${stated.path("relation")}.at.${name}`,
          value,
          reason,
          fix: fits
            ? `place its origin with ${ranges
                .map((one) => `${one.name} from ${one.minimum} to ${one.maximum}`)
                .join(" and ")} at this heading`
            : "turn it or enlarge the room, because its box is wider than the room at this heading",
          ...(fits
            ? { feasible: { kind: "range", minimum, maximum, unit: "m" } }
            : {}),
        });
  }

  function advise(): string {
    const { origin, exact } = findClearFurnishOrigin(placed, others, floor);
    if (origin === null)
      return exact
        ? "turn it, free some of the floor or enlarge the room, because no clear origin exists in the room at this heading"
        : "move one of them or take a larger room";
    return `move its origin to x ${origin.x}, z ${origin.y}, ${exact ? "the nearest" : "a"} clear origin at this heading`;
  }
}
