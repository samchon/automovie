import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { add, chamferedXZ, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/**
 * A rectangular mat with a pointed arch woven toward its `+Z` end and a fringe
 * at both ends.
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
  const top = add(thickness, mul(0.15, thickness));
  const halfLength = mul(0.5, length);

  const archSection = (y: Value): readonly Point[] => [
    { x: mul(-0.35, width), y, z: mul(-0.4, length) },
    { x: mul(0.35, width), y, z: mul(-0.4, length) },
    { x: mul(0.35, width), y, z: mul(0.25, length) },
    { x: 0, y, z: mul(0.4, length) },
    { x: mul(-0.35, width), y, z: mul(0.25, length) },
  ];
  const fringe = (name: string, side: 1 | -1): Node<IAutoMovieModelElement> => {
    const inner = mul(side * 0.5, length);
    const outer = mul(side * 0.52, length);
    const section = (y: Value): readonly Point[] => [
      { x: mul(-0.48, width), y, z: inner },
      { x: mul(0.48, width), y, z: inner },
      { x: mul(0.48, width), y, z: outer },
      { x: mul(-0.48, width), y, z: outer },
    ];
    return {
      id: name,
      shape: {
        type: "loft",
        outer: [section(0), section(mul(0.5, thickness))],
      },
      color: "#e6d9b8",
    };
  };
  const zone = (
    name: "kneeZone" | "palmZone" | "foreheadZone",
    distance: "kneeDistance" | "palmDistance" | "foreheadDistance",
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    kind: "surface",
    direction: "normal",
    symmetry: "none",
    at: {
      part: "arch",
      align: { y: "max" },
      offset: { z: sub({ dimension: distance }, halfLength) },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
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
        kind: { value: "prayerMat", options: RITUAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { length: 1, width: -0.28 },
          minimum: 0,
          reason: "The mat is long enough for its cut corners.",
        },
        {
          terms: { kneeDistance: 1, zoneDepth: -0.5 },
          minimum: 0,
          reason: "The knee zone lies on the mat.",
        },
        {
          terms: { palmDistance: 1, kneeDistance: -1 },
          minimum: 0,
          reason: "The palms rest beyond the knees.",
        },
        {
          terms: { foreheadDistance: 1, palmDistance: -1 },
          minimum: 0,
          reason: "The forehead rests beyond the palms.",
        },
        {
          terms: { length: 1, foreheadDistance: -1, zoneDepth: -0.5 },
          minimum: 0,
          reason: "The forehead zone lies on the mat.",
        },
        {
          terms: { width: 1, zoneWidth: -1 },
          minimum: 0,
          reason: "The zones lie within the mat's width.",
        },
      ],
    },
    parts: [
      {
        id: "mat",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ(width, length, 0),
            chamferedXZ(width, length, thickness),
          ],
        },
        color: "#2e6b5e",
      },
      {
        id: "arch",
        shape: {
          type: "loft",
          outer: [archSection(thickness), archSection(top)],
        },
        color: "#b8952f",
      },
      fringe("fringeNear", -1),
      fringe("fringeFar", 1),
    ],
    sites: [
      zone("kneeZone", "kneeDistance"),
      zone("palmZone", "palmDistance"),
      zone("foreheadZone", "foreheadDistance"),
    ],
    stands: true,
    physics: { mass, material: "fabric" },
  };
}
