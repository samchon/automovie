import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A carbine's stock, which slides back along its tube to lengthen the pull, or
 * a pump shotgun's fore-end, which slides back.
 */
export function declareSlidingAction(
  kind: "carbine" | "shotgun",
): IFirearmMechanism<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
> {
  return {
    parts: [],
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
    ],
    sites: [],
  };
}
