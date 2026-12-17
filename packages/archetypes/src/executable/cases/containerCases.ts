import { AutoMovieArchetypeBox } from "../../props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "../../props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypePourVessel } from "../../props/container/AutoMovieArchetypePourVessel";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The facts that make each container right beyond what every model keeps. */
export const containerCases: Readonly<Record<string, IArchetypeCase>> = {
  "container-box-over-lifting-limit": {
    create: () => AutoMovieArchetypeBox.create({ load: 25.5 }, 3),
    refused: true,
  },
  "container-box-two-hand-grips": {
    create: () => AutoMovieArchetypeBox.create({ load: 10 }, 3),
    promises: [
      {
        name: "the box stands on the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["box"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the stacking site lies on the box's top",
        read: {
          type: "distance",
          from: { parts: ["box"], align: { y: "max" } },
          to: { site: "top" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the left and right grips sit on opposite side walls, a box width apart",
        read: {
          type: "distance",
          from: { site: "right" },
          to: { site: "left" },
          along: "x",
        },
        equals: { read: { type: "extent", along: "x", parts: ["box"] } },
        within: 1e-9,
      },
      {
        name: "the front surface is as wide as the box",
        read: { type: "size", site: "front", of: "width" },
        equals: { read: { type: "extent", along: "x", parts: ["box"] } },
        within: 1e-9,
      },
      {
        name: "the load is part of the carried mass",
        read: { type: "mass" },
        least: 10,
      },
    ],
  },
  "container-box-negative-load": {
    create: () => AutoMovieArchetypeBox.create({ load: -1 }, 3),
    refused: true,
  },
  "container-cup": {
    create: () =>
      AutoMovieArchetypePourVessel.create(
        { kind: "cup", height: 0.055, diameter: 0.082 },
        1,
      ),
    promises: [
      {
        name: "the inside is open from the mouth down to the floor",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.065, z: 0 } },
          to: { at: { x: 0, y: 0.02, z: 0 } },
        },
        equals: 0,
      },
      {
        name: "a finger passes the handle's loop",
        read: {
          type: "crossings",
          from: { at: { x: -0.03, y: 0.0275, z: -0.052 } },
          to: { at: { x: 0.03, y: 0.0275, z: -0.052 } },
        },
        equals: 0,
      },
    ],
  },
  "container-pitcher": {
    create: () =>
      AutoMovieArchetypePourVessel.create(
        { kind: "pitcher", height: 0.17, diameter: 0.11 },
        1,
      ),
    promises: [
      {
        name: "the inside is open from the mouth down to the floor",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.18, z: 0 } },
          to: { at: { x: 0, y: 0.02, z: 0 } },
        },
        equals: 0,
      },
      {
        name: "a finger passes the handle's loop",
        read: {
          type: "crossings",
          from: { at: { x: -0.03, y: 0.085, z: -0.07 } },
          to: { at: { x: 0.03, y: 0.085, z: -0.07 } },
        },
        equals: 0,
      },
    ],
  },
  "container-cup-fill-above-full": {
    create: () => AutoMovieArchetypeDrinkware.create({ kind: "cup", fill: 1.5 }),
    refused: true,
  },
  "container-cup-fill-below-empty": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({ kind: "cup", fill: -0.5 }),
    refused: true,
  },
};
