import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../sport/equipment/AutoMovieArchetypeIceSkate";
import { ICE_SKATE_FIT } from "./ICE_SKATE_FIT";
import { ICE_SKATE_GEOMETRY } from "./ICE_SKATE_GEOMETRY";

/**
 * A boot on two holders over one steel runner, the toe toward +Z, with the ankle
 * shell over the heel half.
 */
export function declareIceSkate(
  dimensions: IAutoMovieModelDimensions<"mass">,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeIceSkate.Affordance, "mass"> {
  const { mass } = dimensions.values as Readonly<Record<"mass", number>>;
  const { width, sole, collar, holder, steel, thickness } = ICE_SKATE_GEOMETRY;
  const { foot, blade } = ICE_SKATE_FIT;
  const holders = [
    { name: "holder-front", z: blade / 3 },
    { name: "holder-rear", z: -blade / 3 },
  ] as const;
  return {
    id,
    name: "hockey skate",
    dimensions,
    parts: [
      {
        id: "boot",
        color: "#182432",
        shape: { type: "box", width, height: sole, depth: foot },
      },
      {
        id: "ankle-shell",
        color: "#273645",
        shape: { type: "box", width, height: collar, depth: foot / 2 },
      },
      {
        id: "runner",
        color: "#adb8c0",
        shape: { type: "box", width: thickness, height: steel, depth: blade },
      },
      ...holders.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: "#ecf0ee",
          shape: {
            type: "box",
            width: width / 3,
            height: holder,
            depth: blade / 5,
          },
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "runner", align: { y: "min" } } },
      ...holders.map(
        ({ name, z }): IAutoMovieModelConnection => ({
          parent: { part: "runner", align: { y: "max" }, offset: { z } },
          child: { part: name, align: { y: "min" } },
        }),
      ),
      {
        parent: { part: "runner", align: { y: "max" }, offset: { y: holder } },
        child: { part: "boot", align: { y: "min" } },
      },
      {
        parent: { part: "boot", align: { y: "max", z: "min" } },
        child: { part: "ankle-shell", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "boot",
        kind: "socket",
        at: { part: "boot", align: { y: "max" }, offset: { z: -foot / 4 } },
      },
      {
        id: "blade",
        kind: "socket",
        at: { part: "runner", align: { y: "min" } },
      },
      {
        id: "leftEdge",
        kind: "socket",
        at: { part: "runner", align: { x: "max", y: "min" } },
      },
      {
        id: "rightEdge",
        kind: "socket",
        at: { part: "runner", align: { x: "min", y: "min" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
