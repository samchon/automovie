import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import type { IStageWeaponHead } from "./IStageWeaponHead";

type Measure = IAutoMovieModelDeclaration.IBind<
  number,
  AutoMovieArchetypeStageWeaponProp.Dimension
>;

/**
 * A ball on a thin connector that swings up to half a turn about the shaft's
 * top. The hinge's axis points out of the silhouette along `+Z`.
 */
export function declareStageLinkedHead(shaft: Measure): IStageWeaponHead {
  const height = { dimension: "height" } as const;
  const pivot = { part: "shaft", align: { y: "max" } } as const;
  return {
    shaft: 0.5,
    parts: [
      {
        id: "connector",
        color: "#6b7075",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.32, right: shaft },
          from: pivot,
          to: { part: "ornament" },
        },
      },
      {
        id: "ornament",
        color: "#53575b",
        shape: { type: "sphere", radius: { operator: "*", left: 0.11, right: height } },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "ornament", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "link",
        kind: "hinge",
        at: { ...pivot, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: 180,
        carries: ["connector", "ornament"],
      },
    ],
    sites: [
      {
        id: "end",
        kind: "surface",
        direction: "along",
        at: { part: "ornament", align: { y: "max" } },
      },
    ],
  };
}
