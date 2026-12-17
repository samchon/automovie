import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../architecture/structure/AutoMovieArchetypeRoundabout";
import { ROUNDABOUT_BAR } from "./ROUNDABOUT_BAR";
import { ROUNDABOUT_DECK } from "./ROUNDABOUT_DECK";
import { ROUNDABOUT_INBOARD } from "./ROUNDABOUT_INBOARD";

/**
 * A round platform on the spindle with four upright grab bars inboard of its
 * rim, a quarter turn apart.
 */
export function declareRoundaboutDisc(
  radius: number,
  height: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.DiscAffordance,
  AutoMovieArchetypeRoundabout.DiscDimension
> {
  // 60 kg a square metre of steel deck: a provisional construction estimate.
  const mass: number = 60 * Math.PI * radius * radius;
  const reach: number = radius - ROUNDABOUT_INBOARD;
  const bars = [
    { id: "bar0", out: { x: 0, y: 0, z: 1 } },
    { id: "bar1", out: { x: 1, y: 0, z: 0 } },
    { id: "bar2", out: { x: 0, y: 0, z: -1 } },
    { id: "bar3", out: { x: -1, y: 0, z: 0 } },
  ] as const;
  return {
    name: "roundabout disc",
    dimensions: {
      family: "roundaboutDisc",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: { radius: "m", height: "m", mass: "kg" },
    },
    derived: { radius, height, mass },
    parts: [
      {
        id: "platform",
        color: "#3a86ff",
        shape: { type: "cylinder", radius, height: ROUNDABOUT_DECK },
      },
      ...bars.map(({ id, out }): IAutoMovieModelElement => {
        const foot = { x: out.x * reach, z: out.z * reach };
        return {
          id: `${id}Post`,
          color: "#333333",
          shape: {
            type: "strut",
            radius: 0.02,
            from: { part: "platform", align: { y: "max" }, offset: foot },
            to: {
              part: "platform",
              align: { y: "max" },
              offset: { ...foot, y: ROUNDABOUT_BAR },
            },
          },
        };
      }),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "platform",
        kind: "surface",
        at: { part: "platform", align: { y: "max" } },
        width: 2 * radius,
        depth: 2 * radius,
      },
      ...bars.map(
        ({
          id,
          out,
        }): IAutoMovieModelSite<AutoMovieArchetypeRoundabout.DiscAffordance> => ({
          id,
          kind: "handle",
          symmetry: "round",
          grip: "power",
          at: {
            part: `${id}Post`,
            align: { y: "max" },
            axes: "model",
            facing: { out, along: { x: 0, y: 1, z: 0 } },
          },
          length: 0.2,
          aperture: 0.03,
        }),
      ),
    ],
    physics: { mass, material: "steel" },
  };
}
