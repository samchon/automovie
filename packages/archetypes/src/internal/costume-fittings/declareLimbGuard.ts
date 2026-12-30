import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import type { IArmourShell } from "./IArmourShell";
import { armourSleeve } from "./armourSleeve";

/**
 * An open-ended forearm or shin plate centred on the selected segment, in a
 * front and a back half. The back one swings from the limb's outer side.
 *
 * No strap is drawn on the inner side, where the halves meet when shut.
 *
 * @param right Whether it is a right limb's, whose outer side is `-X`.
 */
export function declareLimbGuard(
  fitted: boolean,
  right: boolean,
  build: AutoMovieArchetypeArmour.IBuild,
  color: string,
): IArmourShell {
  const height = { dimension: "height" } as const;
  const half = (id: string, from: number, to: number): IArmourShell.Part => ({
    id,
    color,
    surface: "steel",
    shape: armourSleeve(
      height,
      { operator: "*", left: 0.5, right: { dimension: "width" } },
      { operator: "*", left: 0.5, right: { dimension: "depth" } },
      { dimension: "thickness" },
      build.facet,
      fitted,
      { from, to },
    ),
  });
  return {
    parts: [half("guard", 0, 180), half("guard-back", 180, 360)],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: { operator: "*", left: -0.5, right: height } },
        },
        child: { part: "guard" },
      },
      { parent: { part: "guard" }, child: { part: "guard-back" } },
    ],
    joints: [
      {
        id: "open",
        kind: "hinge",
        at: {
          part: "guard",
          align: { x: right ? "min" : "max", z: "min" },
          facing: {
            out: { x: 0, y: right ? 1 : -1, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        travel: build.opening.limb,
        carries: ["guard-back"],
      },
    ],
  };
}
