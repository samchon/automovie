import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { STAGE_BLADE_GUARD_DEPTH } from "./STAGE_BLADE_GUARD_DEPTH";
import { STAGE_BLADE_PROFILES } from "./STAGE_BLADE_PROFILES";
import { STAGE_FITTED_CARRIER_GAP } from "./STAGE_FITTED_CARRIER_GAP";
import { STAGE_FITTED_CARRIER_MASS } from "./STAGE_FITTED_CARRIER_MASS";
import { STAGE_FITTED_CARRIER_WALL } from "./STAGE_FITTED_CARRIER_WALL";

/**
 * A square channel on a closed base, as deep as the padded two-handed sword
 * reaches beyond its crossguard and one gap wider all round than its end cap.
 */
export function declareStageFittedCarrier(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageFittedCarrier.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFittedCarrier.Affordance,
  AutoMovieArchetypeStageFittedCarrier.Dimension
> {
  const { display } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageFittedCarrier.Dimension, number>
  >;
  const { grip, cap } = STAGE_BLADE_PROFILES.longsword;
  const wall: number = STAGE_FITTED_CARRIER_WALL;
  const channel: number = sumArchetypeTerms([sumArchetypeTerms([1], [-1, grip], [-1, STAGE_BLADE_GUARD_DEPTH]), display]);
  const opening: number = sumArchetypeTerms([2, sumArchetypeTerms([cap, display], [STAGE_FITTED_CARRIER_GAP])]);
  const outer: number = sumArchetypeTerms([1, opening], [2, wall]);

  return {
    id,
    name: "fitted padded display carrier",
    dimensions,
    derived: { length: sumArchetypeTerms([1, wall], [1, channel]), opening },
    parts: [
      {
        id: "base",
        color: "#49415c",
        shape: { type: "box", width: outer, height: wall, depth: outer },
      },
      ...(["left-wall", "right-wall"] as const).map(
        (id) =>
          ({
            id,
            color: "#756688",
            shape: { type: "box", width: wall, height: channel, depth: outer },
          }) as const,
      ),
      ...(["front-wall", "rear-wall"] as const).map(
        (id) =>
          ({
            id,
            color: "#8a789c",
            shape: {
              type: "box",
              width: opening,
              height: channel,
              depth: wall,
            },
          }) as const,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...(
        [
          ["left-wall", { x: "max" }],
          ["right-wall", { x: "min" }],
          ["front-wall", { z: "max" }],
          ["rear-wall", { z: "min" }],
        ] as const
      ).map(
        ([part, edge]) =>
          ({
            parent: { part: "base", align: { ...edge, y: "max" } },
            child: { part, align: { ...edge, y: "min" } },
          }) as const,
      ),
    ],
    sites: [
      {
        id: "mouth",
        kind: "socket",
        at: { part: "base", align: { y: "max" }, offset: { y: channel } },
      },
      ...(
        [
          ["opening", sumArchetypeTerms([1, channel], [1, display])],
          ["seated", display],
        ] as const
      ).map(
        ([id, above]) =>
          ({
            id,
            kind: "socket",
            at: {
              part: "base",
              align: { y: "max" },
              offset: { y: sumArchetypeTerms([1, above], [STAGE_FITTED_CARRIER_GAP]) },
              facing: { out: { x: 0, y: -1, z: 0 } },
            },
          }) as const,
      ),
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "right-wall",
          align: { x: "min", y: "max" },
          offset: { y: sumArchetypeTerms([-0.5, outer]) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: STAGE_FITTED_CARRIER_MASS, material: "foam" },
  };
}
