import type { IStandingFittings } from "../../vehicle-structures/IStandingFittings";
import { STANDING_BUILD } from "../../vehicle-structures/STANDING_BUILD";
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
    at: readonly [x: number, y: number, z: number];
    radius: number;
    out: -1 | 1;
    fittings: IStandingFittings;
  }>,
): Readonly<{
  solids: Readonly<Record<"stopHousing" | "stopBezel", IPartSolid>>;
  member: IPartMember;
}> {
  const { at, radius, out, fittings } = pole;
  const { housing, below, bezel, cap, press } = { ...STANDING_BUILD, ...fittings.build }.button;
  const y: number = at[1] - below;
  const depth: number = radius + housing.depth;
  const away = (x: number): readonly [number, number, number] => [at[0] + out * x, y, at[2]];
  const outward = facing(out === 1 ? "+x" : "-x");
  return {
    solids: {
      // From the middle of the pole outward.
      stopHousing: boxSolid("abs", [depth, housing.height, housing.width], away(0.5 * depth)),
      stopBezel: tubeSolid("abs", [bezel.outer, bezel.inner], bezel.height, away(depth), {
        turn: outward,
      }),
    },
    member: {
      joint: {
        type: "slide",
        at: away(depth + cap.face),
        turn: facing(out === 1 ? "-x" : "+x"),
        range: [0, press],
      },
      solids: {
        cap: tubeSolid("abs", [cap.radius, 0], cap.face - cap.back, away(depth + cap.back), {
          turn: outward,
        }),
      },
      sites: { stopButtonFace: roundContact(cap.radius, away(depth + cap.face), outward) },
    },
  };
}
