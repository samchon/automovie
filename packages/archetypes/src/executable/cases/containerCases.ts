import { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";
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
  "container-tray-smula": {
    create: () => AutoMovieArchetypeTray.create({ kind: "tray", model: "smula" }, 4),
    promises: [
      {
        name: "the tray is IKEA's 520 mm wide (SMULA)",
        read: { type: "extent", along: "x" },
        equals: 0.52,
        within: 1e-9,
      },
      {
        name: "the tray is 350 mm deep",
        read: { type: "extent", along: "z" },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "the tray is 30 mm tall",
        read: { type: "extent", along: "y" },
        equals: 0.03,
        within: 1e-9,
      },
    ],
  },
  "container-basket-handle": {
    create: () =>
      AutoMovieArchetypeTray.create({ kind: "basket", model: "risatorp42" }, 2),
    promises: [
      {
        name: "each wall stands on the floor",
        each: "wall",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { parts: ["$"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the inside is the floor's top",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "inside" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the handle bar is 120 mm over the rim",
        read: {
          type: "distance",
          from: { parts: ["wallFront"], align: { y: "max" } },
          to: { site: "handle" },
          along: "y",
        },
        equals: 0.12,
        within: 1e-9,
      },
      {
        name: "the handle is midway between the front and back walls",
        read: {
          type: "distance",
          from: { parts: null, align: { z: "center" } },
          to: { site: "handle" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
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
