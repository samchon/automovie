import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_ACTIONS_ESTIMATES } from "../stage-mechanisms/HANDGUN_ACTIONS_ESTIMATES";
import type { IFirearmMechanism } from "./IFirearmMechanism";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * What the hand that holds a handgun takes: the grip standing on the origin
 * with its backstrap at `z = 0`, and the trigger at its reach ahead of the
 * backstrap, a little below the grip's top.
 *
 * @param height The grip's height.
 * @param color The grip's color.
 */
export function declareHandgunHold(
  height: Quantity,
  color: string,
): IFirearmMechanism<"grip" | "trigger", Dimension> {
  const { grip, density, trigger } = HANDGUN_ACTIONS_ESTIMATES;
  const gripDepth: Quantity = { dimension: "gripDepth" };
  return {
    parts: [
      {
        id: "grip",
        color,
        density,
        shape: { type: "box", width: grip, height, depth: gripDepth },
      },
      {
        id: "trigger",
        color: "#55595f",
        shape: {
          type: "box",
          width: trigger.width,
          height: trigger.height,
          depth: trigger.depth,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "grip", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "grip",
          align: { y: "max", z: "min" },
          offset: { y: -trigger.drop, z: { dimension: "triggerReach" } },
        },
        child: { part: "trigger", align: { z: "max" } },
      },
    ],
    joints: [
      {
        id: "trigger",
        kind: "trigger",
        at: {
          part: "trigger",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: { dimension: "triggerTravel" },
        carries: ["trigger"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: gripDepth,
        length: height,
      },
    ],
  };
}
