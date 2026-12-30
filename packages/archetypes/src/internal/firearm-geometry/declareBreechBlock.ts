import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { stroked } from "../rig-ties/stroked";
import type { ILongGunLockSizesBreech } from "../stage-mechanisms/ILongGunLockSizesBreech";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * The block that closes a breech-loader's barrel and runs back in the receiver,
 * which opens the ejection port. A pump or a lever draws it; a carbine's is
 * drawn by itself.
 *
 * @param drive The joint that draws it.
 */
export function declareBreechBlock(
  { radius, port, body }: ILongGunLockSizesBreech,
  color: string,
  drive?: "pump" | "lever",
): Pick<
  IFirearmMechanism<
    AutoMovieArchetypeLongGun.Affordance,
    AutoMovieArchetypeLongGun.Dimension
  >,
  "parts" | "joints"
> & {
  readonly couplings: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelCoupling,
    AutoMovieArchetypeLongGun.Dimension
  >[];
} {
  const breech = { part: "receiver", align: { z: "max" } } as const;
  return {
    parts: [
      {
        id: "breech-block",
        color,
        shape: {
          type: "strut",
          radius,
          from: { ...breech, offset: { z: difference<AutoMovieArchetypeLongGun.Dimension>(scaled<never>(-1, port), body) } },
          to: breech,
        },
      },
    ],
    joints: [
      {
        id: "action",
        kind: "slider",
        at: {
          ...breech,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: port,
        carries: ["breech-block"],
        rides: null,
      },
    ],
    couplings: drive === undefined
      ? []
      : [stroked<AutoMovieArchetypeLongGun.Dimension>("action", drive)],
  };
}
