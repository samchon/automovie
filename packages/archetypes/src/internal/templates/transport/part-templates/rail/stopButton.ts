import type { IStandingFittings } from "../../vehicle-structures/IStandingFittings";
import { STANDING_BUILD } from "../../vehicle-structures/STANDING_BUILD";
import { STANDING_COLORS } from "../../vehicle-structures/STANDING_COLORS";
import type { PartPoint } from "../mechanism/PartPoint";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { roundContact } from "../mechanism/roundContact";
import { tubeSolid } from "../mechanism/tubeSolid";

/**
 * A stop button in a housing that closes round an upright pole.
 *
 * @param pole The middle and the radius of the pole, metres, which way across the vehicle the
 *   button faces, and what it is made to.
 */
export function stopButton(
  pole: Readonly<{
    at: PartPoint;
    radius: PartMeasure;
    out: -1 | 1;
    fittings: IStandingFittings;
  }>,
): Readonly<{
  solids: Readonly<Record<"stopHousing" | "stopBezel", IPartSolid>>;
  member: IPartMember;
}> {
  const { at, radius, out, fittings } = pole;
  const colors = { ...STANDING_COLORS, ...fittings.colors };
  const { housing, below, bezel, cap, press } = { ...STANDING_BUILD, ...fittings.build }.button;
  const y: PartMeasure = minus(at[1], below);
  const depth: PartMeasure = plus(radius, housing.depth);
  const away = (x: PartMeasure): PartPoint => [plus(at[0], times(out, x)), y, at[2]];
  const outward = facing(out === 1 ? "+x" : "-x");
  return {
    solids: {
      // From the middle of the pole outward.
      stopHousing: boxSolid("abs", [depth, housing.height, housing.width], away(times(0.5, depth)), {
        color: colors.housing,
      }),
      stopBezel: tubeSolid("abs", [bezel.outer, bezel.inner], bezel.height, away(depth), {
        turn: outward,
        color: colors.bezel,
      }),
    },
    member: {
      joint: {
        type: "slide",
        at: away(plus(depth, cap.face)),
        turn: facing(out === 1 ? "-x" : "+x"),
        range: [0, press],
      },
      solids: {
        cap: tubeSolid("abs", [cap.radius, 0], minus(cap.face, cap.back), away(plus(depth, cap.back)), {
          turn: outward,
          color: colors.button,
        }),
      },
      sites: { stopButtonFace: roundContact(cap.radius, away(plus(depth, cap.face)), outward) },
    },
  };
}
