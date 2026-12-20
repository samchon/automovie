import { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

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
        {
          location: {
            file: "src/executable/cases/scenicShipCases.ts",
            line: 25,
            column: 7,
          },
          ...WATERCRAFT_INPUTS.scenicShip.oared,
        },
        1,
      ),
    promises: [
      {
        name: "the walkway's outer edge runs along the rail, half the 4.4 m beam out",
        read: { type: "distance", from: { at: {} }, to: { site: "deck" }, along: "x" },
        equals: { read: { type: "size", site: "deck", of: "width" }, times: -0.5, plus: 2.2 },
        within: 1e-9,
      },
      stands("the walkway stands at the freeboard", "deck", "y", 0.65),
      {
        name: "the walkway is as wide as the boarding gap is deep; its width is a construction estimate no source states",
        read: { type: "size", site: "deck", of: "width" },
        equals: { read: { type: "size", site: "boarding", of: "depth" } },
        within: 1e-9,
      },
      {
        name: "the walkway runs the middle two-thirds",
        read: { type: "size", site: "deck", of: "depth" },
        equals: 40 / 3,
        within: 1e-9,
      },
      {
        name: "the helm stands aft of amidships and on the ship; how far aft is a construction estimate no source states",
        read: { type: "distance", from: { at: {} }, to: { site: "helm" }, along: "z" },
        least: -10,
        most: 0,
      },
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
    create: () =>
      AutoMovieArchetypeScenicShip.create(
        {
          location: {
            file: "src/executable/cases/scenicShipCases.ts",
            line: 76,
            column: 7,
          },
          ...WATERCRAFT_INPUTS.scenicShip.squareSail,
        },
        1,
      ),
    promises: [
      stands("the boarding gap is amidships", "boarding", "z", 0),
      {
        name: "the boarding gap spans the clear space between its two gate posts",
        read: { type: "size", site: "boarding", of: "width" },
        equals: {
          read: {
            type: "distance",
            from: { parts: ["post-port-aft-2"], align: { z: "max" } },
            to: { parts: ["post-port-fore-0"], align: { z: "min" } },
            along: "z",
          },
        },
        within: 1e-9,
      },
    ],
  },
  "scenic-ship-wheelhouse-19-m": {
    create: () =>
      AutoMovieArchetypeScenicShip.create(
        {
          location: {
            file: "src/executable/cases/scenicShipCases.ts",
            line: 103,
            column: 7,
          },
          ...WATERCRAFT_INPUTS.scenicShip.wheelhouse,
        },
        1,
      ),
    promises: [
      {
        name: "the helm stands under the wheelhouse roof's middle",
        read: {
          type: "distance",
          from: { parts: ["wheelhouse-roof"], align: { z: "center" } },
          to: { site: "helm" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the helm stands forward of amidships and on the ship; how far forward is a construction estimate no source states",
        read: { type: "distance", from: { at: {} }, to: { site: "helm" }, along: "z" },
        least: 0,
        most: 19 / 2,
      },
    ],
  },
};
