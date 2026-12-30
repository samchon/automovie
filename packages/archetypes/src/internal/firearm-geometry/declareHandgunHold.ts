import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * What the hand that holds a handgun takes: the grip standing on the origin
 * with its backstrap at `z = 0`, and the trigger at its reach ahead of the
 * backstrap, a little below the grip's top.
 *
 * @param height The grip's height.
 * @param color The grip's color.
 * @param fitting The trigger's color.
 * @param build The gun's build.
 * @param well The wall round a magazine's well through the grip; a solid grip
 *   when absent.
 */
export function declareHandgunHold(
  height: Quantity,
  color: string,
  fitting: string,
  build: AutoMovieArchetypeHandgun.IBuild,
  well?: number,
): IFirearmMechanism<"grip" | "trigger", Dimension> {
  const { grip, density, trigger } = build;
  const gripDepth: Quantity = { dimension: "gripDepth" };
  return {
    parts: [
      {
        id: "grip",
        color,
        density,
        shape:
          well === undefined
            ? { type: "box", width: grip, height, depth: gripDepth }
            : {
                type: "extrusion",
                outer: rectangleOutline<Dimension>(grip, gripDepth),
                holes: [
                  rectangleOutline<Dimension>(
                    difference<Dimension>(grip, scaled<Dimension>(2, well)),
                    difference(gripDepth, scaled<Dimension>(2, well)),
                  ),
                ],
                depth: height,
              },
      },
      {
        id: "trigger",
        color: fitting,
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
        parent: {
          part: null,
          offset: { y: scaled(0.5, height), z: scaled(0.5, gripDepth) },
          // The well's outline lies across the grip, its depth up it.
          turn: well === undefined ? undefined : { x: -90 },
        },
        child: { part: "grip" },
      },
      {
        parent: {
          part: null,
          offset: {
            y: difference(height, trigger.drop),
            z: { dimension: "triggerReach" },
          },
        },
        child: { part: "trigger", align: { z: "max" } },
      },
    ],
    joints: [
      {
        id: "trigger",
        kind: "slider",
        axis: PRESSED,
        label: "trigger",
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
        symmetry: "none",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: gripDepth,
        length: height,
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeHandgun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
