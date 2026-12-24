import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { siteOnTop } from "./internal/siteOnTop";
import { siteSpans } from "./internal/siteSpans";
import { standsOnFloor } from "./internal/standsOnFloor";

/** The base stays on the floor under every turn of the seat. */
const STANDS: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  standsOnFloor("caster-"),
];

/** The back stays clear of the column and the base below the seat. */
const CLEARS_BASE: IArchetypePromise = {
  name: "the back clears the column and the spokes",
  read: {
    type: "gap",
    from: ["back"],
    to: ["column", "spoke-0", "spoke-1", "spoke-2", "spoke-3", "spoke-4"],
  },
  least: 0.03,
};

/** The corners of a seat site, as shares of its width and depth. */
const SITE_CORNERS = [
  { name: "front right", u: 0, v: 0 },
  { name: "front left", u: 1, v: 0 },
  { name: "rear right", u: 0, v: 1 },
  { name: "rear left", u: 1, v: 1 },
] as const;

/**
 * The two corner seats turn out of the rear corners and lie on the seat, and
 * the back's top takes an arm over its whole width.
 */
const CORNERS: readonly IArchetypePromise[] = [
  ...(
    [
      ["leftCornerSeat", "x", "max"],
      ["leftCornerSeat", "z", "min"],
      ["leftCornerSeat", "z", "max"],
      ["rightCornerSeat", "x", "min"],
      ["rightCornerSeat", "z", "min"],
      ["rightCornerSeat", "z", "max"],
    ] as const
  ).flatMap(([site, along, end]): IArchetypePromise[] => {
    const edge: IArchetypePromise.Bound = {
      read: { type: "extent", parts: ["seat"], along, end },
    };
    return SITE_CORNERS.map(({ name, u, v }) => ({
      name: `the ${site}'s ${name} corner stays on the seat toward its ${along} ${end} edge`,
      read: {
        type: "distance",
        from: { at: {} },
        to: { site, u, v },
        along,
      },
      ...(end === "max" ? { most: edge } : { least: edge }),
    }));
  }),
  ...(["leftCornerSeat", "rightCornerSeat"] as const).flatMap(
    (site): IArchetypePromise[] => [
      {
        name: `the ${site} faces diagonally out of its corner`,
        read: { type: "angle", from: { site, axis: "z" }, to: "z" },
        equals: 45,
        within: 1e-6,
      },
      {
        name: `the ${site} is level`,
        read: { type: "angle", from: { site, axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  ),
  {
    name: "the left corner seat faces away from the left arm",
    read: {
      type: "angle",
      from: { site: "leftCornerSeat", axis: "z" },
      to: "x",
    },
    equals: 135,
    within: 1e-6,
  },
  {
    name: "the back-top drape faces up",
    read: { type: "angle", from: { site: "backTopDrape", axis: "y" }, to: "y" },
    equals: 0,
    within: 1e-6,
  },
  siteOnTop("backTopDrape", "back"),
  ...siteSpans("backTopDrape", "back"),
];

/** The office chair's swivel and recline, and the sofa and armchair corners. */
export const seatArticulationCases: Readonly<Record<string, IArchetypeCase>> = {
  "seat-office-rest": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 93, column: 7 },
          kind: "office",
          ...FURNITURE_INPUTS.seat.office,
        },
        31,
      ),
    promises: [
      ...STANDS,
      {
        name: "the swivel stands over the column",
        read: {
          type: "distance",
          from: { parts: ["column"], align: { y: "max" } },
          to: { site: "swivel" },
        },
        equals: 0,
      },
      {
        name: "the swivel turns about the vertical axis",
        read: { type: "angle", from: { site: "swivel", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the recline turns on the pin at the middle of the seat's rear",
        read: {
          type: "distance",
          from: { parts: ["seat"], align: { y: "center", z: "min" } },
          to: { site: "recline" },
        },
        equals: 0,
      },
      {
        name: "the upright back faces ahead",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "seat-office-swivel": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 137, column: 7 },
          kind: "office",
          ...FURNITURE_INPUTS.seat.office,
          backHeight: 0.45,
        },
        31,
      ),
    state: { swivel: 90 },
    promises: [
      ...STANDS,
      {
        name: "a quarter swivel turns the sitter to the left",
        read: { type: "angle", from: { site: "seat", axis: "z" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the back turns with the seat",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the left arm turns with the seat",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftArm" },
          along: "z",
        },
        most: -0.2,
      },
      {
        name: "the seat keeps its height through the swivel",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "seatHeight" } },
      },
    ],
  },
  "seat-office-recline-end": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 185, column: 7 },
          kind: "office",
          ...FURNITURE_INPUTS.seat.office,
          backHeight: 0.45,
        },
        31,
      ),
    state: { recline: 25 },
    promises: [
      ...STANDS,
      CLEARS_BASE,
      {
        name: "the reclined back tilts its face 25 degrees up",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 25,
        within: 1e-6,
      },
      {
        name: "the reclined back leans to the rear",
        read: {
          type: "distance",
          from: { site: "recline" },
          to: { site: "grip" },
          along: "z",
        },
        most: -0.1,
      },
      {
        name: "the reclined back leaves the arms and their posts",
        read: {
          type: "gap",
          from: ["back"],
          to: ["arm-left", "arm-right", "arm-post-left", "arm-post-right"],
        },
        least: 0.03,
      },
    ],
  },
  "seat-office-swivel-recline": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 227, column: 7 },
          kind: "office",
          ...FURNITURE_INPUTS.seat.office,
          backHeight: 0.45,
        },
        31,
      ),
    state: { swivel: -180, recline: 25 },
    promises: [
      ...STANDS,
      CLEARS_BASE,
      {
        name: "the back faces the rear at the swivel's other end, tilted up",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 155,
        within: 1e-6,
      },
      {
        name: "the seat faces the rear at the swivel's other end",
        read: { type: "angle", from: { site: "seat", axis: "z" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "seat-office-recline-past-stop": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 256, column: 7 },
          kind: "office",
          ...FURNITURE_INPUTS.seat.office,
        },
        31,
      ),
    state: { recline: 26 },
    refused: true,
  },
  "seat-office-recline-forward": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 269, column: 7 },
          kind: "office",
          ...FURNITURE_INPUTS.seat.office,
        },
        31,
      ),
    state: { recline: -1 },
    refused: true,
  },
  "seat-sofa-corners": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 282, column: 7 },
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
        },
        31,
      ),
    promises: [RESTING_PROMISE, ...CORNERS],
  },
  "seat-armchair-corners": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/seatArticulationCases.ts", line: 294, column: 7 },
          kind: "armchair",
          ...FURNITURE_INPUTS.seat.armchair,
        },
        31,
      ),
    promises: [RESTING_PROMISE, ...CORNERS],
  },
};
