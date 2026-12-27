import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { spanPromise } from "./internal/spanPromise";

const { meditationCushion, prayerMat, incenseStick, incenseBurner } =
  AutoMovieArchetypeRitualProps.REFERENCE;
type Changes = Partial<Record<AutoMovieArchetypeRitualProps.Dimension, number>>;

const cushion = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "meditationCushion",
    ...meditationCushion,
    ...changes,
  });

const mat = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "prayerMat",
    ...prayerMat,
    ...changes,
  });

const stick = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "incenseStick",
    ...incenseStick,
    ...changes,
  });

const burner = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "incenseBurner",
    ...incenseBurner,
    ...changes,
  });

const faulty = (
  create: () => IAutoMovieModelDeclaration,
  faults: string,
): IArchetypeCase => ({ create, faults });

/** What a sitter and a hand need of the cushion, mat, stick and burner. */
export const ritualPropsCases: Readonly<Record<string, IArchetypeCase>> = {
  "ritual-props-meditation-cushion-rest": {
    create: () => cushion(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["body"]),
      spanPromise("y", "height"),
      facingPromise("seat", "y", 0),
      {
        name: "the seat is the cushion's height up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
      {
        name: "the seat reaches as far behind the middle as before it",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "z",
        },
        equals: {
          read: { type: "size", site: "seat", of: "depth" },
          times: 0.5,
        },
      },
      {
        name: "the seat's corners lie on the round face",
        read: { type: "size", site: "seat", of: "width" },
        equals: {
          read: { type: "dimension", id: "faceDiameter" },
          times: Math.SQRT1_2,
        },
        within: 1e-9,
      },
    ],
  },
  "ritual-props-meditation-cushion-foreign-dimension": faulty(
    () => cushion({ thickness: prayerMat.thickness }),
    OTHER_KIND_REASON,
  ),
  "ritual-props-prayer-mat-rest": {
    create: () => mat(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["mat"]),
      spanPromise("z", "length", ["mat"]),
      facingPromise("kneeZone", "y", 0),
      facingPromise("palmZone", "y", 0),
      facingPromise("foreheadZone", "y", 0),
      {
        name: "the knees rest their distance from the near end",
        read: {
          type: "distance",
          from: { parts: ["mat"], align: { z: "min" } },
          to: { site: "kneeZone" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "kneeDistance" } },
      },
      {
        name: "the palms rest beyond the knees",
        read: {
          type: "distance",
          from: { site: "kneeZone" },
          to: { site: "palmZone" },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "palmDistance" },
          plus: { read: { type: "dimension", id: "kneeDistance" }, times: -1 },
        },
      },
      {
        name: "the forehead touches the mat's top",
        read: {
          type: "distance",
          from: { parts: ["mat"], align: { y: "max" } },
          to: { site: "foreheadZone" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the tassels hang on the mat's far end",
        read: {
          type: "distance",
          from: { parts: ["mat"], align: { z: "max" } },
          to: { parts: ["fringeFar"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the tassels hang on the mat's near end",
        read: {
          type: "distance",
          from: { parts: ["mat"], align: { z: "min" } },
          to: { parts: ["fringeNear"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
      },
    ],
  },
  "ritual-props-prayer-mat-foreign-dimension": faulty(
    () => mat({ diameter: meditationCushion.diameter }),
    OTHER_KIND_REASON,
  ),
  "ritual-props-prayer-mat-square": {
    create: () => mat({ width: 1.2 }),
    promises: [RESTING_PROMISE, spanPromise("x", "width", ["mat"])],
  },
  "ritual-props-prayer-mat-knees-off-the-mat": faulty(
    () => mat({ kneeDistance: 0.05 }),
    "The knee zone lies on the mat.",
  ),
  "ritual-props-prayer-mat-palms-off-the-mat": faulty(
    () => mat({ palmDistance: 1.12 }),
    "The palm zone lies on the mat.",
  ),
  "ritual-props-prayer-mat-without-places": {
    create: () =>
      AutoMovieArchetypeRitualProps.create({
        kind: "prayerMat",
        width: 0.9,
        length: 1.4,
        thickness: 0.01,
        mass: 1.1,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["mat"]),
      facingPromise("top", "y", 0),
    ],
  },
  "ritual-props-prayer-mat-forehead-off-the-mat": faulty(
    () => mat({ foreheadDistance: 1.12 }),
    "The forehead zone lies on the mat.",
  ),
  "ritual-props-prayer-mat-wide-zones": faulty(
    () => mat({ zoneWidth: 0.8 }),
    "The zones lie within the mat's width.",
  ),
  "ritual-props-incense-stick-rest": {
    create: () => stick(),
    promises: [
      RESTING_PROMISE,
      liesOn("ember", "coating"),
      facingPromise("tip", "y", 0),
      {
        name: "the ember glows at the top of the stick",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "coatedDiameter" } },
        },
      },
      {
        name: "the hand pinches the middle of the bare end",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "bareLength" }, times: 0.5 },
      },
    ],
  },
  "ritual-props-incense-stick-foreign-dimension": faulty(
    () => stick({ ashDepth: incenseBurner.ashDepth }),
    OTHER_KIND_REASON,
  ),
  "ritual-props-incense-stick-bare-too-long": faulty(
    () => stick({ bareLength: 0.3 }),
    "The bare end is part of the stick.",
  ),
  "ritual-props-incense-stick-thin-coating": faulty(
    () => stick({ coatedDiameter: 0.001 }),
    "The coating wraps the core.",
  ),
  "ritual-props-incense-burner-rest": {
    create: () => burner(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["wall"]),
      liesOn("floor", "footA"),
      liesOn("floor", "footB"),
      liesOn("floor", "footC"),
      liesOn("ash", "floor"),
      facingPromise("ashMount", "y", 0),
      {
        name: "a stick is planted at the top of the ash",
        read: {
          type: "distance",
          from: { parts: ["ash"], align: { y: "min" } },
          to: { site: "ashMount" },
          along: "y",
        },
        equals: { read: { type: "size", site: "ashMount", of: "depth" } },
      },
      {
        name: "the ash lies below the rim",
        read: {
          type: "distance",
          from: { site: "ashMount" },
          to: { parts: ["wall"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "height" },
          plus: {
            read: { type: "dimension", id: "floorThickness" },
            times: -1,
            plus: { read: { type: "dimension", id: "ashDepth" }, times: -1 },
          },
        },
      },
    ],
  },
  "ritual-props-incense-burner-foreign-dimension": faulty(
    () => burner({ bareLength: incenseStick.bareLength }),
    OTHER_KIND_REASON,
  ),
  "ritual-props-incense-burner-solid-wall": faulty(
    () => burner({ wallThickness: 0.04 }),
    "The wall leaves room for ash above the floor.",
  ),
  "ritual-props-incense-burner-overfilled": faulty(
    () => burner({ ashDepth: 0.052 }),
    "The ash stays inside the bowl.",
  ),
  "ritual-props-incense-burner-wide-feet": faulty(
    () => burner({ footDiameter: 0.02 }),
    "The three feet stand under the floor.",
  ),
};
