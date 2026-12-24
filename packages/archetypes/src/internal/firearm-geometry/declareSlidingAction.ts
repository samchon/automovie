import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import type { ILongGunLockSizesBreech } from "../stage-mechanisms/ILongGunLockSizesBreech";
import { releaseChannel } from "../rig-ties/releaseChannel";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareBreechBlock } from "./declareBreechBlock";

/**
 * What slides on a gun: its stock, which goes back along its tube to lengthen the
 * pull and stays where its undrawn lever is let go, or its fore-end, a pump that
 * goes back and draws the breech block.
 */
export function declareSlidingAction(
  slides: "sliding-stock" | "pump",
  breech: ILongGunLockSizesBreech,
  build: AutoMovieArchetypeLongGun.IBuild,
): IFirearmMechanism<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
> {
  const block = declareBreechBlock(
    breech,
    build.fittingColor,
    slides === "pump" ? slides : undefined,
  );
  return {
    parts: block.parts,
    connections: [],
    joints: [
      slides === "sliding-stock"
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
    rig:
      slides === "sliding-stock"
        ? {
            channels: [releaseChannel("stockRelease")],
            couplings: [
              {
                type: "sum",
                id: "stockCatch",
                terms: [{ coordinate: { of: "stock" }, factor: 1 }],
                range: { least: 0, most: 0 },
                while: [
                  {
                    coordinate: { of: "stockRelease" },
                    range: { least: 0, most: 0 },
                  },
                ],
                at: "engaged",
              },
            ],
          }
        : undefined,
  };
}
