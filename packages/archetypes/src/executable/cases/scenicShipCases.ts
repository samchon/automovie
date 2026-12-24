import { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";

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

/** One of the reference ships with its author's changes. */
const ship =
  (kind: AutoMovieArchetypeScenicShip.Kind) =>
  (change: Partial<AutoMovieArchetypeScenicShip.ISharedParams> = {}) =>
    AutoMovieArchetypeScenicShip.create({
      location: { file: "src/executable/cases/scenicShipCases.ts", line: 28, column: 5 },
      ...WATERCRAFT_INPUTS.scenicShip[kind],
      ...change,
    });

/**
 * A box of a hull, 19 m long, 5 m wide and 1.1 m deep in the water. Its mass is
 * that of the water it displaces, by Archimedes.
 */
const BARGE = {
  length: 19, beam: 5, draft: 1.1, waterline: 5, quarterBeam: 5, runWidth: 5,
  sternWidth: 5, stemWidth: 5, water: 1025, mass: 1025 * 19 * 5 * 1.1,
} as const;

/** The three kinds of ship, afloat, steered, rowed and rigged. */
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
      stands("the walkway runs down the middle", "top", "x", 0),
      {
        name: "the walkway passes between the benches of both sides",
        read: { type: "gap", from: ["bench-port-1"], to: ["bench-starboard-1"] },
        least: { read: { type: "size", site: "top", of: "width" } },
      },
      stands("the walkway stands at the freeboard", "top", "y", 0.65),
      {
        name: "the walkway is as wide as the boarding gap is deep; its width is authored",
        read: { type: "size", site: "top", of: "width" },
        equals: { read: { type: "size", site: "boarding", of: "depth" } },
        within: 1e-9,
      },
      {
        name: "the walkway runs the middle two-thirds",
        read: { type: "size", site: "top", of: "depth" },
        equals: 40 / 3,
        within: 1e-9,
      },
      {
        name: "the helm stands aft of amidships and on the ship; how far aft is authored",
        read: { type: "distance", from: { at: {} }, to: { site: "helm" }, along: "z" },
        least: -10,
        most: 0,
      },
      ...["port", "starboard"].flatMap((side: string): IArchetypePromise[] =>
        [0, 1, 2, 3].map(
          (bench: number): IArchetypePromise => ({
            name: `the rower at the ${side} bench ${bench} has the oar astern, in front of the knees`,
            read: {
              type: "distance",
              from: { site: `rower-${side}-${bench}` },
              to: { site: `oar-${side}-${bench}` },
              along: "z",
            },
            equals: { read: { type: "dimension", id: "lockAft" }, times: -1 },
            within: 1e-9,
          }),
        ),
      ),
    ],
  },
  "scenic-ship-oar-lifted": {
    create: ship("oared"),
    state: travelEndState("oarDip-port-0"),
    promises: [
      {
        name: "a lifted oar's blade stands clear of the water",
        read: { type: "extent", along: "y", parts: ["blade-port-0"], end: "min" },
        equals: { read: { type: "dimension", id: "bladeClear" } },
        within: 1e-6,
      },
    ],
  },
  "scenic-ship-tiller-hard-over": {
    create: ship("oared"),
    state: travelEndState("rudder"),
    promises: [
      {
        name: "the tiller swings over the rail",
        read: { type: "gap", from: ["tiller-bar", "tiller-grip"], to: ["rail-starboard"] },
        least: 0.02,
      },
    ],
  },
  "scenic-ship-of-six-benches": {
    create: () => ship("oared")({ benches: 6, benchPitch: 1.1 }),
    promises: [
      {
        name: "the sixth rower sits two benches ahead of the boarding gap's first",
        read: {
          type: "distance",
          from: { site: "rower-port-3" },
          to: { site: "rower-port-5" },
          along: "z",
        },
        equals: 2.2,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ship("oared"), {
    "scenic-ship-oared-lighter-than-its-hull": [
      { mass: 8000 },
      "The mass is no less than a hull of this draft and form displaces.",
    ],
    "scenic-ship-benches-over-its-passage": [
      { walkway: 2 },
      "The passage runs between the benches of both sides.",
    ],
  }),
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
            from: { parts: ["post-port-aft-10"], align: { z: "max" } },
            to: { parts: ["post-port-fore-0"], align: { z: "min" } },
            along: "z",
          },
        },
        within: 1e-9,
      },
      {
        name: "the lowest sail ends 2.6 m over the deck",
        read: { type: "extent", along: "y", parts: ["sail-0-0"], end: "min" },
        equals: 2.5 + 2.6,
        within: 1e-9,
      },
      {
        name: "an upper sail ends over the yard below it",
        read: { type: "gap", from: ["sail-1-1"], to: ["yard-1-0"] },
        least: 0.099,
      },
      {
        name: "the wind fills a sail ahead of its yard",
        read: {
          type: "distance",
          from: { parts: ["yard-1-0"], align: { z: "center" } },
          to: { parts: ["sail-1-0"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "sailBelly" }, plus: 0.001 },
        within: 1e-9,
      },
    ],
  },
  "scenic-ship-of-one-mast": {
    create: () =>
      ship("squareSail")({ masts: [{ at: 2, height: 12, yards: 3 }], sailBelly: 0 }),
    promises: [
      {
        name: "the mast stands as high over the deck as its author says",
        read: { type: "extent", along: "y", parts: ["mast-0"] },
        equals: 12,
        within: 1e-9,
      },
      {
        name: "its third yard crosses it",
        read: { type: "gap", from: ["yard-0-2"], to: ["mast-0"] },
        most: 1e-3,
      },
    ],
  },
  "scenic-ship-longship": {
    create: () =>
      AutoMovieArchetypeScenicShip.create({
        location: { file: "src/executable/cases/scenicShipCases.ts", line: 217, column: 7 },
        kind: "own",
        name: "longship",
        form: { lines: "fine", built: "wood", helm: "oar", oars: true, sails: true },
        length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65,
        masts: [{ at: 0, height: 9, yards: 1 }],
      }),
    promises: [
      {
        name: "a ship of oars and a sail has its mast between the benches of both sides",
        read: { type: "gap", from: ["mast-0"], to: ["bench-port-1", "bench-starboard-1"] },
        least: 0.3,
      },
      {
        name: "its sail hangs over the rowers' rail",
        read: { type: "gap", from: ["sail-0-0"], to: ["rail-starboard"] },
        least: 0.1,
      },
    ],
  },
  "scenic-ship-box-barge": {
    create: () => ship("wheelhouse")(BARGE),
    promises: [
      {
        name: "a hull that weighs as much water as a box holds is that box",
        read: { type: "dimension", id: "keelWidth" },
        equals: 5,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ship("wheelhouse"), {
    "scenic-ship-barge-overloaded": [
      { ...BARGE, mass: 1.01 * BARGE.mass },
      "The mass is no more than a hull of this draft and form displaces.",
    ],
  }),
  "scenic-ship-wheel-hard-to-port": {
    create: ship("wheelhouse"),
    state: travelEndState("helmWheel"),
    promises: [
      {
        name: "the rudder's blade swings 35 degrees toward port",
        read: {
          type: "distance",
          from: { parts: ["rudder-stock"] },
          to: { parts: ["rudder-blade"] },
          along: "x",
        },
        equals: {
          read: { type: "dimension", id: "rudderLength" },
          times: 0.5 * Math.sin((35 * Math.PI) / 180),
        },
        within: 1e-6,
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
        name: "the house is as high inside as its author's 2.15 m",
        read: {
          type: "distance",
          from: { site: "helm" },
          to: { parts: ["wheelhouse-roof"], align: { y: "min" } },
          along: "y",
        },
        equals: 2.15,
        within: 1e-9,
      },
      {
        name: "the helm stands forward of amidships and on the ship; how far forward is authored",
        read: { type: "distance", from: { at: {} }, to: { site: "helm" }, along: "z" },
        least: 0,
        most: 19 / 2,
      },
    ],
  },
};
