import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import type { ILongGunLockSizesBreech } from "../stage-mechanisms/ILongGunLockSizesBreech";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareBreechBlock } from "./declareBreechBlock";

/**
 * A carbine's stock, which slides back along its tube to lengthen the pull, or
 * a pump shotgun's fore-end, which slides back and draws the breech block.
 */
export function declareSlidingAction(
  kind: "carbine" | "shotgun",
  breech: ILongGunLockSizesBreech,
  build: AutoMovieArchetypeLongGun.IBuild,
): IFirearmMechanism<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
> {
  const block = declareBreechBlock(
    breech,
    build.fittingColor,
    kind === "shotgun" ? "pump" : undefined,
  );
  return {
    parts: block.parts,
    connections: [],
    joints: [
      kind === "carbine"
        ? {
            id: "stock",
            kind: "slider",
            at: {
              part: "stock",
              align: { z: "min" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            travel: { dimension: "travel" },
            carries: ["stock"],
            rides: null,
          }
        : {
            id: "pump",
            kind: "slider",
            at: {
              part: "fore-end",
              align: { x: "center", y: "center", z: "center" },
              axes: "model",
              facing: {
                out: { x: 0, y: -1, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            travel: { dimension: "travel" },
            carries: ["fore-end"],
            rides: null,
          },
      ...block.joints,
    ],
    sites: [],
  };
}
