import { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** A site stands this far from the model's origin along one axis. */
function stands(
  name: string,
  site: string,
  along: "x" | "y" | "z",
  equals: number,
): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals,
    within: 1e-9,
  };
}

/** The ships whose walkway, boarding gap and helm the deleted tests placed. */
export const scenicShipCases: Readonly<Record<string, IArchetypeCase>> = {
  "scenic-ship-oared-20-m": {
    create: () =>
      AutoMovieArchetypeScenicShip.create(
        { kind: "oared", length: 20, beam: 4.4, freeboard: 0.65 },
        1,
      ),
    promises: [
      stands("the walkway runs a half-metre inside the rail", "deck", "x", 2.2 - 0.5),
      stands("the walkway stands at the freeboard", "deck", "y", 0.65),
      {
        name: "the walkway is a metre wide",
        read: { type: "size", site: "deck", of: "width" },
        equals: 1,
        within: 1e-9,
      },
      {
        name: "the walkway runs the middle two-thirds",
        read: { type: "size", site: "deck", of: "depth" },
        equals: 40 / 3,
        within: 1e-9,
      },
      stands("the helm stands aft", "helm", "z", -20 * 0.322),
      ...["port", "starboard"].flatMap((side: string): IArchetypePromise[] =>
        [0, 1, 2, 3].map(
          (bench: number): IArchetypePromise => ({
            name: `the oared ship seats a rower at its ${side} bench ${bench}`,
            read: {
              type: "distance",
              from: { at: {} },
              to: { site: `rower-${side}-${bench}` },
            },
            least: -100,
          }),
        ),
      ),
    ],
  },
  "scenic-ship-square-sail": {
    create: () => AutoMovieArchetypeScenicShip.create({ kind: "squareSail" }, 1),
    promises: [
      stands("the boarding gap is amidships", "boarding", "z", 0),
      {
        name: "the boarding gap is 1.4 m less the posts",
        read: { type: "size", site: "boarding", of: "width" },
        equals: 1.4 - 0.07,
        within: 1e-9,
      },
    ],
  },
  "scenic-ship-wheelhouse-19-m": {
    create: () =>
      AutoMovieArchetypeScenicShip.create({ kind: "wheelhouse", length: 19 }, 1),
    promises: [stands("the helm stands forward", "helm", "z", 19 * 0.16)],
  },
};
