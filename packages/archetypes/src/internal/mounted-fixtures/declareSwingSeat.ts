import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";

/**
 * A seat hanging on a chain at each side from the pivot axis, which is the
 * model's origin.
 */
export function declareSwingSeat(
  swing: AutoMovieArchetypeSwing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwing.SeatAffordance,
  AutoMovieArchetypeSwing.SeatDimension
> {
  const { seatWidth: width, seatDepth: depth, grip } = swing;
  const { pivot, clearance, seatMass: mass, thickness, chainDiameter, gripLength } = swing;
  const chains = [
    {
      id: "rightChain",
      link: "rightChainLink",
      side: "min",
      x: -width / 2,
    },
    {
      id: "leftChain",
      link: "leftChainLink",
      side: "max",
      x: width / 2,
    },
  ] as const;
  return {
    type: "model",
    id: swing.id === undefined ? "swingSeat" : `${swing.id}-seat`,
    location: swing.location,
    name: "swing seat",
    draw: {
      family: "swingSeat",
      units: {
        pivot: "m", clearance: "m", length: "m", width: "m", depth: "m",
        mass: "kg", grip: "m", gripLength: "m", thickness: "m", chainDiameter: "m",
      },
      fixed: { pivot, clearance, width, depth, mass, grip, gripLength, thickness, chainDiameter },
      laws: {
        length: { operator: "-", left: { dimension: "pivot" }, right: { dimension: "clearance" } },
      },
      limits: {
        clearance: { unit: "m", minimum: "thickness", maximum: "pivot", open: "both", required: true, source: "Suspended seat clearance" },
        gripLength: { unit: "m", minimum: 0, maximum: null, open: "minimum", required: true, source: "Usable chain length" },
      },
      // @todo These rows go when the compiler can hold a grip's whole length on
      // the bar that carries it; that relation then takes their place.
      constraints: [
        { terms: { length: 1, grip: -1, gripLength: -0.5 }, minimum: 0, reason: "The full grip must lie below the pivot." },
        { terms: { grip: 1, gripLength: -0.5 }, minimum: 0, reason: "The grip must clear the seat." },
      ],
    },
    parts: [
      {
        id: "seat",
        color: "#222222",
        shape: { type: "box", width, height: thickness, depth },
      },
      ...chains.map(
        ({ link, side, x }): IAutoMovieModelElement => ({
          id: link,
          color: "#9a9a9a",
          shape: {
            type: "strut",
            radius: chainDiameter / 2,
            from: { part: null, offset: { x } },
            to: { part: "seat", align: { x: side, y: "max" } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: { operator: "*", left: -1, right: { dimension: "length" } } } },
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
          length: gripLength,
          aperture: chainDiameter,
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
