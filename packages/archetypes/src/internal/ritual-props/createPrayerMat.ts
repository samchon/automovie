import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { touching } from "../contact-surfaces/touching";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** How many tassels hang on each end. */
const TASSELS: number = 24;

/** A tassel's width as a share of its step, and its length of the mat's. */
const TASSEL: number = 0.6;
const FRINGE: number = 0.03;

/** Why the size that the places share is above zero. */
const SPREAD = {
  zoneWidth: "Each zone holds a contact across the mat.",
  zoneDepth: "Each zone holds a contact along the mat.",
} as const;

/**
 * A rectangular mat with a border and a pointed arch woven toward its `+Z` end
 * and a row of tassels on both ends.
 *
 * The weave is drawn flush on the mat's top, so the whole top is one flat face.
 * A place on it stands only where its author states how far in it lies.
 */
export function createPrayerMat(
  params: AutoMovieArchetypeRitualProps.IPrayerMatParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const zoneWidth = { dimension: "zoneWidth" } as const;
  const zoneDepth = { dimension: "zoneDepth" } as const;
  const mass = { dimension: "mass" } as const;
  const halfLength = scaled(0.5, length);

  /** A rectangle inset from every edge by a share of the mat's width. */
  const inset = (share: number): readonly Corner[] => {
    const x = scaled(0.5 - share, width);
    const y = difference(halfLength, scaled(share, width));
    return [
      { x: scaled(-1, x), y: scaled(-1, y) },
      { x, y: scaled(-1, y) },
      { x, y },
      { x: scaled(-1, x), y },
    ];
  };
  const arch: readonly Corner[] = (
    [
      [-0.3, -0.42],
      [0.3, -0.42],
      [0.3, 0.2],
      [0.27, 0.27],
      [0.17, 0.34],
      [0, 0.42],
      [-0.17, 0.34],
      [-0.27, 0.27],
      [-0.3, 0.2],
    ] as const
  ).map(([across, along]) => ({
    x: scaled(across, width),
    y: scaled(along, length),
  }));
  /** The tassels hang from a narrow woven edge, X across and Y outward. */
  const comb: readonly Corner[] = [
    { x: scaled(-0.5, width), y: 0 },
    { x: scaled(0.5, width), y: 0 },
    ...Array.from({ length: TASSELS }, (_, i) => i).flatMap(
      (i): readonly Corner[] => {
        const middle: number = 0.5 - (i + 0.5) / TASSELS;
        const half: number = (0.5 * TASSEL) / TASSELS;
        const root = scaled(0.2 * FRINGE, length);
        const tip = scaled(FRINGE, length);
        return [
          { x: scaled(middle + half, width), y: root },
          { x: scaled(middle + half, width), y: tip },
          { x: scaled(middle - half, width), y: tip },
          { x: scaled(middle - half, width), y: root },
        ];
      },
    ),
  ];
  const fringe = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "extrusion", outer: comb, depth: scaled(0.5, thickness) },
    color: "#e6d9b8",
  });
  const hem = (
    name: string,
    side: 1 | -1,
  ): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: null,
      offset: { z: scaled(side, halfLength) },
      facing: {
        out: { x: 0, y: 0, z: side },
        along: { x: side, y: 0, z: 0 },
      },
    },
    // Laid flat, its own +Z points down.
    child: { part: name, align: { z: "max" } },
  });
  const weave = (name: string): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: "mat",
      align: { y: "max" },
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: -1, y: 0, z: 0 } },
    },
    child: { part: name },
  });
  const zones = (
    [
      { name: "kneeZone", distance: "kneeDistance", reason: "The knee zone lies on the mat." },
      { name: "palmZone", distance: "palmDistance", reason: "The palm zone lies on the mat." },
      { name: "foreheadZone", distance: "foreheadDistance", reason: "The forehead zone lies on the mat." },
    ] as const
  ).filter(({ distance }) => fixed[distance] !== undefined);
  const zone = ({ name, distance }: (typeof zones)[number]): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    kind: "surface",
    direction: "normal",
    symmetry: "none",
    at: {
      part: "mat",
      align: { y: "max" },
      offset: { z: difference({ dimension: distance }, halfLength) },
    },
    width: zoneWidth,
    depth: zoneDepth,
  });

  return {
    type: "model",
    location,
    id: id ?? "prayerMat",
    name: "prayer mat",
    draw: {
      family: "ritualProps",
      units: RITUAL_PROPS_UNITS,
      seed,
      fixed,
      bands: RITUAL_PROPS_BANDS.prayerMat,
      choices: {
        kind: {
          value: "prayerMat",
          options: {
            ...RITUAL_PROPS_OPTIONS,
            prayerMat: {
              limits: {
                ...RITUAL_PROPS_OPTIONS.prayerMat.limits,
                ...statedLimits<Dimension>(fixed, RITUAL_PROPS_UNITS, {
                  kneeDistance: "The knee zone lies ahead of the near end.",
                  palmDistance: "The palm zone lies ahead of the near end.",
                  foreheadDistance: "The forehead zone lies ahead of the near end.",
                }),
                ...(zones.length === 0
                  ? statedLimits<Dimension>(fixed, RITUAL_PROPS_UNITS, SPREAD)
                  : authoredLimits<Dimension>(RITUAL_PROPS_UNITS, SPREAD)),
              },
            },
          },
        },
      },
      constraints: [
        {
          terms: { length: 1, width: -1 },
          minimum: 0,
          reason: "The mat runs longer than it is wide.",
        },
        ...zones.flatMap(({ distance, reason }) => [
          { terms: { [distance]: 1, zoneDepth: -0.5 }, minimum: 0, reason },
          { terms: { length: 1, [distance]: -1, zoneDepth: -0.5 }, minimum: 0, reason },
        ]),
        ...(zones.length === 0 ? [] : [{
          terms: { width: 1, zoneWidth: -1 },
          minimum: 0,
          reason: "The zones lie within the mat's width.",
        }]),
      ],
    },
    parts: [
      {
        id: "mat",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#2e6b5e",
      },
      {
        id: "border",
        shape: { type: "sheet", outline: inset(0.04), holes: [inset(0.08)] },
        color: "#b8952f",
      },
      {
        id: "arch",
        shape: { type: "sheet", outline: arch },
        color: "#7c2f2a",
      },
      fringe("fringeNear"),
      fringe("fringeFar"),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "mat", align: { y: "min" } },
      },
      weave("border"),
      weave("arch"),
      hem("fringeNear", -1),
      hem("fringeFar", 1),
    ],
    sites: touching([
      {
        id: "top",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: { part: "mat", align: { y: "max" } },
        width,
        depth: length,
      },
      ...zones.map(zone),
    ]),
    stands: true,
    physics: { mass, material: "fabric" },
  };
}
