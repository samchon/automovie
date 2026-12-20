import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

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
    ["front", corner("min", "max"), corner("max", "max")],
    ["back", corner("max", "min"), corner("min", "min")],
    ["left", corner("max", "max"), corner("max", "min")],
    ["right", corner("min", "min"), corner("min", "max")],
  ];
  return {
    create: () => AutoMovieArchetypeTable.create({ location: { file: "src/executable/cases/tableCases.ts", line: 27, column: 19 },  ...specimens[kind] }, 42),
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
    create: () => AutoMovieArchetypeTable.create({ location: { file: "src/executable/cases/tableCases.ts", line: 57, column: 19 },  ...specimens[kind] }, 42),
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
    create: () => AutoMovieArchetypeTable.create({ location: { file: "src/executable/cases/tableCases.ts", line: 103, column: 19 },  kind: "serviceCounter", size: "length30", mass: 62 }),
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
    create: () => AutoMovieArchetypeTable.create({ location: { file: "src/executable/cases/tableCases.ts", line: 114, column: 19 },  kind: "bar", length: 1.8, mass: 79 }, 42),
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
      AutoMovieArchetypeTable.create({ location: { file: "src/executable/cases/tableCases.ts", line: 142, column: 7 }, 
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
};
