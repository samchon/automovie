import { AutoMovieArchetypeFireRing } from "../../templates/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower } from "../../templates/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeTent } from "../../templates/nature/AutoMovieArchetypeTent";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

/** A six-sided ring of its author's own sizes, its plates this thick. */
const ownRing = (wall: number) =>
  asPartCase(
    "case",
    AutoMovieArchetypeFireRing.part({
      kind: "campground",
      plates: 6,
      diameter: 1.2,
      height: 0.35,
      wall,
      massKg: 60,
    }),
  );

/** A smaller tent of its author's own sizes, with a change laid over them. */
const ownTent = (
  changes: Partial<Record<AutoMovieArchetypeTent.Size, number>>,
) => {
  const { mass: massKg, ...rest } = changes;
  return asPartCase(
    "case",
    AutoMovieArchetypeTent.part({
      kind: "reliefFamily",
      width: 3,
      ridge: 2,
      centre: 1.8,
      wall: 0.9,
      base: 4,
      endWidth: 1.2,
      door: 1,
      doorWidth: 1,
      cabinWidth: 2.7,
      cabinLength: 1.9,
      cabinCentre: 1.65,
      cabinWall: 0.8,
      innerWidth: 0.8,
      innerHeight: 1.3,
      canvas: 0.001,
      massKg: massKg ?? 15,
      ...rest,
    }),
  );
};

/** Fire rings, tents and flowers. */
export const outdoorCases: Readonly<Record<string, IArchetypeCase>> = {
  "fire-ring-campground": {
    create: () =>
      AutoMovieArchetypeFireRing.part({
        kind: "campground",
      }),
    promises: [
      {
        name: "the rim stands on the top edge of the wall",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { site: "edge" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the fire is at the centre of the ring",
        read: {
          type: "distance",
          from: { site: "fire" },
          to: { at: {} },
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "fire-ring-of-own-sizes": {
    create: () => ownRing(0.01),
    promises: [
      {
        name: "six plates stand 1.2 m apart across their faces",
        read: { type: "extent", along: "z" },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "the ring is as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "the rim lies in the middle of the wall",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "edge" },
          along: "z",
        },
        equals: 0.595,
        within: 1e-9,
      },
      {
        name: "the ring weighs what its author says",
        read: { type: "mass" },
        equals: 60,
        within: 1e-9,
      },
    ],
  },
  "fire-ring-without-room": {
    create: () => ownRing(0.61),
    faults: "The wall leaves room for the fire.",
  },
  "fire-ring-published-in-own-size": {
    create: () =>
      AutoMovieArchetypeFireRing.part({
        kind: "campground",
        diameter: 1.2,
      }),
    promises: [spanPromise("x", "diameter")],
  },
  "tent-relief-family-doors": {
    create: () =>
      asPartCase(
        "case",
        AutoMovieArchetypeTent.part({
          kind: "reliefFamily",
        }),
        { seed: 1 },
      ),
    promises: [
      {
        name: "the outer doors stand at the two ends of the vestibules",
        read: {
          type: "distance",
          from: { site: "backDoor" },
          to: { site: "frontDoor" },
          along: "z",
        },
        equals: { read: { type: "extent", along: "z" } },
        within: 1e-9,
      },
    ],
  },
  "tent-of-own-sizes": {
    create: () => ownTent({}),
    promises: [
      {
        name: "the ridge is as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 1.801,
        within: 1e-6,
      },
      {
        name: "the inner wall stands as far inside as the two widths leave",
        read: {
          type: "gap",
          from: ["tent/innerWallLeft"],
          to: ["tent/wallLeft"],
        },
        equals: 0.149,
        within: 1e-6,
      },
    ],
  },
  "tent-with-its-front-shut": {
    create: () => ownTent({}),
    state: { frontLeftFlap: 90, frontRightFlap: 90 },
    promises: [
      {
        name: "the shut flaps span the door behind its jambs",
        read: { type: "extent", parts: ["frontLeftFlap/flap", "frontRightFlap/flap"], along: "x" },
        equals: 1,
        within: 1e-6,
      },
      {
        name: "the back door stays open",
        read: { type: "gap", from: ["backLeftFlap/flap"], to: ["backRightFlap/flap"] },
        equals: 1,
        within: 1e-6,
      },
    ],
  },
  ...faultyCases(ownTent, {
    "tent-inner-tent-in-vestibule-cloth": [{ cabinLength: 3 }, " enters "],
    "tent-doorway-through-roof": [{ innerHeight: 1.5 }, "crosses itself"],
    "tent-inner-tent-too-wide": [
      { cabinWidth: 3 },
      "The inner tent stands between the outer tent's side walls.",
    ],
  }),
  "flower-stem-bends": {
    create: () =>
      asPartCase(
        "case",
        AutoMovieArchetypeFlower.part({
          massKg: 0.00213,
        }),
        { seed: 1 },
      ),
    state: { stem: 30 },
    promises: [
      {
        name: "a positive turn of the stem leans the bloom toward +Z",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["disc"] },
          along: "z",
        },
        least: { read: { type: "dimension", id: "height" }, times: 0.4 },
      },
    ],
  },
};
