import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";
import { AutoMovieArchetypeLectern } from "../../templates/furniture/AutoMovieArchetypeLectern";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

type Change<T> = Partial<Omit<T, "location" | "kind">>;

const dining = (
  change: Change<AutoMovieArchetypeTable.IKindParams<"dining">> = {},
) =>
  AutoMovieArchetypeTable.create({
    kind: "dining",
    mass: 34,
    ...change,
  });

const bar = (
  change: Change<AutoMovieArchetypeTable.IKindParams<"bar">> = {},
) =>
  AutoMovieArchetypeTable.create({
    kind: "bar",
    length: 1.8,
    mass: 79,
    ...change,
  });

const altar = (
  change: Change<AutoMovieArchetypeTable.IKindParams<"altar">> = {},
) =>
  AutoMovieArchetypeTable.create({
    kind: "altar",
    mass: 145,
    ...change,
  });

const pupilDesk = (
  change: Change<AutoMovieArchetypeTable.IKindParams<"pupilDesk">> = {},
) =>
  AutoMovieArchetypeTable.create({
    kind: "pupilDesk",
    size: "height29",
    ...change,
  });

const console60 = (change: Change<AutoMovieArchetypeConsole.IParams> = {}) =>
  AutoMovieArchetypeConsole.create({
    size: "60in",
    mass: 85,
    ...change,
  });

const lectern = (change: Change<AutoMovieArchetypeLectern.IPartParams> = {}) =>
  AutoMovieArchetypeLectern.part({ mass: 22.5, ...change });

const specimens = {
  dining: { kind: "dining", mass: 34 },
  counter: { kind: "counter", mass: 65, length: 1.8 },
  altar: { kind: "altar", mass: 145 },
  pupilDesk: { kind: "pupilDesk" },
} as const;

/** The four ledges run each along one edge of the top, from one corner to the next. */
function ledges(kind: keyof typeof specimens): IArchetypeCase {
  const corner = (
    x: "min" | "max",
    z: "min" | "max",
  ): ArchetypePoint => ({ parts: ["top"], align: { x, y: "max", z } });
  const edges: readonly [string, ArchetypePoint, ArchetypePoint][] = [
    ["face", corner("min", "max"), corner("max", "max")],
    ["back", corner("max", "min"), corner("min", "min")],
    ["left", corner("max", "max"), corner("max", "min")],
    ["right", corner("min", "min"), corner("min", "max")],
  ];
  return {
    create: () => AutoMovieArchetypeTable.create({ ...specimens[kind] }, 42),
    promises: edges.flatMap(
      ([id, first, last]): IArchetypePromise[] =>
        (
          [
            [0, first],
            [1, last],
          ] as const
        ).map(
          ([u, corner]): IArchetypePromise => ({
            name: `the ${id} ledge ${u === 0 ? "starts" : "ends"} at its corner of the top`,
            read: {
              type: "distance",
              from: { site: id, u },
              to: corner,
            },
            equals: 0,
            within: 1e-9,
          }),
        ),
    ),
  };
}

/** Each support stands on the floor and holds the top from its underside. */
function holds(
  kind: keyof typeof specimens,
  supports: readonly string[],
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeTable.create({ ...specimens[kind] }, 42),
    promises: supports.flatMap((part): IArchetypePromise[] => [
      {
        name: `the ${part} stands on the floor`,
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: [part], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: `the ${part} reaches the top's underside`,
        read: {
          type: "distance",
          from: { parts: [part], align: { y: "max" } },
          to: { parts: ["top"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ]),
  };
}

const LEGS: readonly string[] = [
  "leg-front-left",
  "leg-front-right",
  "leg-back-left",
  "leg-back-right",
];

/** The facts that make each kind of table right beyond what every model keeps. */
export const tableCases: Readonly<Record<string, IArchetypeCase>> = {
  "table-ledges-dining": ledges("dining"),
  "table-ledges-altar": ledges("altar"),
  "table-ledges-counter": ledges("counter"),
  "table-ledges-pupil-desk": ledges("pupilDesk"),
  "table-supports-dining": holds("dining", LEGS),
  "table-supports-pupil-desk": holds("pupilDesk", LEGS),
  "table-supports-altar": holds("altar", ["pedestal-left", "pedestal-right"]),
  "table-supports-counter": holds("counter", ["base"]),
  "table-service-counter-standard": {
    create: () => AutoMovieArchetypeTable.create({ kind: "serviceCounter", size: "length30", mass: 62 }),
    promises: [
      {
        name: "the standard service counter's top is 30 in long (Delfield)",
        read: { type: "size", site: "top", of: "width" },
        equals: 30 * AutoMovieArchetypeUnits.INCH,
        within: 1e-12,
      },
    ],
  },
  "table-bar": {
    create: () => AutoMovieArchetypeTable.create({ kind: "bar", length: 1.8, mass: 79 }, 42),
    promises: [
      {
        name: "a bar counter leaves 12 in of knee room under its top's front (NKBA Guideline 9)",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { z: "max" } },
          to: { parts: ["top"], align: { z: "max" } },
          along: "z",
        },
        equals: 12 * AutoMovieArchetypeUnits.INCH,
        within: 1e-3,
      },
      {
        name: "the base reaches the top's back edge, so the knee room is on the sitting side only",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { z: "min" } },
          to: { parts: ["top"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "table-service-counter-length36": {
    create: () =>
      AutoMovieArchetypeTable.create({
        kind: "serviceCounter",
        size: "length36", mass: 72,
      }),
    promises: [
      {
        name: "the 36 in service counter's top is 36 in long (Delfield)",
        read: { type: "size", site: "top", of: "width" },
        equals: 36 * AutoMovieArchetypeUnits.INCH,
        within: 1e-12,
      },
      ...(["x", "z"] as const).flatMap((along): IArchetypePromise[] => [
        {
          name: `the complete stacking polygon stays inside the upper ${along} edge`,
          read: { type: "siteExtent", site: "stack", along, end: "max" },
          most: { read: { type: "extent", parts: ["top"], along, end: "max" } },
        },
        {
          name: `the complete stacking polygon stays inside the lower ${along} edge`,
          read: { type: "siteExtent", site: "stack", along, end: "min" },
          least: { read: { type: "extent", parts: ["top"], along, end: "min" } },
        },
      ]),
    ],
  },

  "table-dining-own-sizes": {
    create: () =>
      dining({
        height: 0.7,
        length: 2,
        depth: 0.9,
        top: 0.03,
        leg: 0.07,
        legInset: 0.1,
        gripInset: 0.02,
        gripOffset: 0.15,
        mass: 40,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "length"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      partReaches("leg-front-left", "x", "max", 0.935),
      partReaches("leg-front-left", "z", "max", 0.385),
      partReaches("leg-back-right", "y", "max", 0.67),
      // Half the slab under its face, 0.25 m in from the front corner.
      ...placedAt("frontLeftGrip", { x: 0.98, y: 0.685, z: 0.2 }),
      MASS_PROMISE,
    ],
  },
  "table-bar-own-sizes": {
    create: () =>
      bar({
        length: 3,
        height: 1.1,
        depth: 0.8,
        knee: 0.35,
        top: 0.05,
        mass: 90,
      }),
    promises: [
      RESTING_PROMISE,
      partReaches("base", "z", "min", -0.4),
      partReaches("base", "z", "max", 0.05),
      partReaches("base", "y", "max", 1.05),
      ...placedAt("face", { y: 1.1, z: 0.4 }),
      MASS_PROMISE,
    ],
  },
  "table-altar-own-sizes": {
    create: () =>
      altar({
        length: 1.4,
        height: 0.95,
        depth: 0.7,
        pedestalWidth: 0.3,
        pedestalDepth: 0.4,
        pedestalInset: 0.1,
        panel: 0.03,
        gripOffset: 0.2,
        mass: 90,
      }),
    promises: [
      RESTING_PROMISE,
      partReaches("pedestal-left", "x", "max", 0.6),
      partReaches("pedestal-left", "x", "min", 0.3),
      partReaches("pedestal-right", "z", "max", 0.2),
      ...placedAt("frontLeftGrip", { x: 0.5, z: 0.32 }),
      MASS_PROMISE,
    ],
  },
  // A dining table on two pedestals, which has no name here.
  "table-own-parts-on-pedestals": {
    create: () =>
      AutoMovieArchetypeTable.create({
        form: { name: "refectory table", support: "pedestals" },
        ...AutoMovieArchetypeTable.REFERENCE.altar,
        height: 0.75,
        length: 2.4,
        mass: 80,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "length"),
      spanPromise("y", "height"),
      partReaches("pedestal-left", "x", "max", 1.15),
      ...placedAt("frontLeftGrip", { x: 1.1 }),
      MASS_PROMISE,
    ],
  },
  "table-pupil-desk-own-height": {
    create: () => pupilDesk({ size: "specimen", height: 0.6, mass: 11 }),
    promises: [
      RESTING_PROMISE,
      ...placedAt("top", { y: 0.6 }),
      MASS_PROMISE,
    ],
  },
  "table-service-counter-own-length": {
    create: () =>
      AutoMovieArchetypeTable.create({
        kind: "serviceCounter",
        size: "specimen",
        length: 2.2,
        mass: 110,
      }),
    promises: [RESTING_PROMISE, spanPromise("x", "length"), MASS_PROMISE],
  },
  ...faultyCases(dining, {
    "table-leg-past-its-edge": [
      { leg: 0.12 },
      " over the edge of a face of top",
    ],
    "table-shorter-than-its-legs": [
      { length: 0.12 },
      " into leg-",
    ],
    "table-too-shallow-for-four-hands": [
      { depth: 0.28 },
      "The front and the rear grips of a side lie between its legs.",
    ],
    "table-perch-past-the-back": [
      { perchDepth: 0.9 },
      "A person perches on the top.",
    ],
    "table-dining-knee-room": [{ knee: 0.3 }, OTHER_KIND_REASON],
  }),
  ...faultyCases(bar, {
    "table-bar-knee-room-through-the-base": [
      { knee: 0.92 },
      "The base is hollow behind the knee room.",
    ],
  }),
  ...faultyCases(altar, {
    "table-altar-wide-pedestals": [
      { pedestalWidth: 1 },
      " into pedestal-right",
    ],
  }),
  ...faultyCases(pupilDesk, {
    "table-pupil-desk-listed-height": [
      { height: 0.6 },
      "Value differs from the one of height29",
    ],
  }),

  "console-own-sizes": {
    create: () =>
      console60({
        size: "specimen",
        width: 2.1,
        height: 0.75,
        depth: 1,
        reach: 0.6,
        slab: 0.04,
        panel: 0.05,
        mass: 110,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      partReaches("equipment", "z", "max", 0.4),
      partReaches("panel-left", "x", "min", 1),
      partReaches("panel-right", "y", "max", 0.71),
      ...placedAt("edge", { x: 0, y: 0.75, z: 1 }),
      MASS_PROMISE,
    ],
  },
  ...faultyCases(console60, {
    "console-surface-over-the-bay": [
      { reach: 0.9 },
      "The bay behind the work surface is hollow.",
    ],
    "console-without-room-for-legs": [{ panel: 0.8 }, " into panel-right"],
    "console-listed-width": [
      { width: 2 },
      "Value differs from the one of 60in",
    ],
  }),

  "lectern-own-sizes": {
    create: () =>
      lectern({
        width: 0.7,
        depth: 0.5,
        height: 1.3,
        slope: 30,
        slab: 0.03,
        panel: 0.02,
        mass: 30,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      {
        name: "the reading surface lies on the cabinet's sloped top",
        read: { type: "gap", from: ["cabinet"], to: ["surface"] },
        equals: 0,
        within: 1e-6,
      },
      // It falls 0.5 m times the sine of 30 degrees.
      ...placedAt("face", { x: 0, y: 1.05 }),
      {
        name: "the reading surface falls toward the speaker by the slope",
        read: { type: "angle", from: { site: "top", axis: "y" }, to: "y" },
        equals: 30,
        within: 1e-6,
      },
      MASS_PROMISE,
    ],
  },
  ...faultyCases(lectern, {
    "lectern-lower-than-its-slope": [
      { height: 0.1 },
      "The cabinet is hollow at its lower front.",
    ],
    "lectern-upright": [{ slope: 90 }, "Papers lie on the reading surface."],
  }),
};
