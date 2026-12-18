import { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The rims of the crosse's head, scoop to throat. */
const RIMS: string[] = Array.from({ length: 12 }, (_, i: number): string => `rim-${i}`);

/** The implements a player carries, wears or swings: a flag, crosse, lariat, mallet and baton. */
export const carriedCases: Readonly<Record<string, IArchetypeCase>> = {
  "carried-football-flag": {
    create: () => AutoMovieArchetypeFootballFlag.create({}, 1),
    promises: [
      {
        name: "the strip hangs down from its socket at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "carried-lacrosse-crosse": {
    create: () => AutoMovieArchetypeLacrosseCrosse.create({}, 3),
    promises: [
      {
        name: "the scoop is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: RIMS, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the shaft's foot stands at the head's 0.254 m",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["shaft"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.254,
        within: 1e-9,
      },
    ],
  },
  "carried-lariat": {
    create: () => AutoMovieArchetypeLariat.create({ loop: 1.6, spoke: 1.2 }, 2),
    promises: [
      {
        name: "the hondo knot sits at the loop's far side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["hondo"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.8,
        within: 1e-3,
      },
      {
        name: "the spoke runs from the hondo to the swinging hand",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["spoke"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.8 + 0.06 + 1.2,
        within: 1e-3,
      },
    ],
  },
  "carried-polo-mallet": {
    create: () => AutoMovieArchetypePoloMallet.create({ length: 1.3 }, 3),
    promises: [
      {
        name: "the head lies on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the grip tops the mallet at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["grip"], align: { y: "max" } },
          along: "y",
        },
        equals: 1.3,
        within: 1e-9,
      },
    ],
  },
  "carried-relay-baton": {
    create: () => AutoMovieArchetypeRelayBaton.create({}, 4),
    promises: [
      {
        name: "the baton weighs at least the rule's 50 g",
        read: { type: "mass" },
        least: 0.05,
      },
      {
        name: "the grip spans the whole tube",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-12,
      },
    ],
  },
};
