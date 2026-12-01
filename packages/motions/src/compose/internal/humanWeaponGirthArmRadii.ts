import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanWeaponGirthArmRadiiBody } from "./IHumanWeaponGirthArmRadiiBody";
import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";

/*
 * A shown arm's girths at its joints, metres, as its capsules' radii: the
 * upper arm narrows from its own radius at the shoulder to the forearm's at
 * the elbow, where the shown upper arm meets the forearm; the forearm and the
 * fist keep the forearm's radius, which places the fist's axis end one radius
 * behind the knuckles (`HumanWeapon.posed`).
 * Parameter body: The arm's body.
 * Returns: The upper arm's, the forearm's and the fist's end radii.
 */
export function humanWeaponGirthArmRadii(
  body: IHumanWeaponGirthArmRadiiBody,
): [HumanWeaponGirthGirthRadii, HumanWeaponGirthGirthRadii, HumanWeaponGirthGirthRadii] {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  return [
    [m.upperArmRadius, m.forearmRadius],
    [m.forearmRadius, m.forearmRadius],
    [m.forearmRadius, m.forearmRadius],
  ];
}
