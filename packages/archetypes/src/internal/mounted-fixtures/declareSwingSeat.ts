import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../architecture/structure/AutoMovieArchetypeSwing";

/**
 * A seat hanging on a chain at each side from the pivot axis, which is the
 * model's origin.
 */
export function declareSwingSeat(
  swing: Readonly<Record<AutoMovieArchetypeSwing.Dimension, number>>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwing.SeatAffordance,
  AutoMovieArchetypeSwing.SeatDimension
> {
  const { seatWidth: width, seatDepth: depth, grip } = swing;
  const length: number = swing.pivot - swing.clearance;
  // A rubber seat of about 2 kg with its chains: a provisional estimate.
  const mass: number = 4;
  const chains = [
    { id: "rightChain", link: "rightChainLink", side: "min", x: -width / 2 },
    { id: "leftChain", link: "leftChainLink", side: "max", x: width / 2 },
  ] as const;
  return {
    name: "swing seat",
    dimensions: {
      family: "swingSeat",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: { length: "m", width: "m", depth: "m", mass: "kg" },
    },
    derived: { length, width, depth, mass },
    parts: [
      {
        id: "seat",
        color: "#222222",
        shape: { type: "box", width, height: 0.03, depth },
      },
      ...chains.map(
        ({ link, side, x }): IAutoMovieModelElement => ({
          id: link,
          color: "#9a9a9a",
          shape: {
            type: "strut",
            radius: 0.008,
            from: { part: null, offset: { x } },
            to: { part: "seat", align: { x: side, y: "max" } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: -length } },
        child: { part: "seat", align: { y: "max" } },
      },
    ],
    sites: [
      ...chains.map(
        ({
          id,
          side,
        }): IAutoMovieModelSite<AutoMovieArchetypeSwing.SeatAffordance> => ({
          id,
          kind: "handle",
          symmetry: "round",
          grip: "power",
          at: {
            part: "seat",
            align: { x: side, y: "max" },
            offset: { y: grip },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          length: 0.2,
          aperture: 0.02,
        }),
      ),
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width,
        depth,
      },
    ],
    physics: { mass, material: "rubber" },
  };
}
