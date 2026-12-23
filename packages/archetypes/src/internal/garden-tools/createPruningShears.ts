import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

type Affordance = AutoMovieArchetypeGardenTool.Affordance;
type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** Half of the tang's width as a share of the grip's. */
const TANG: number = 0.35;

/** Each grip's cut corners as a share of its thickness. */
const CUT: number = 0.28;

/** The authored relative density of the steel plates and bolt to the padded grips. */
const STEEL_DENSITY: number = 6;

/** The turning blade's tip beside the pivot, as a share of its width. */
const TIP: number = 0.18;

/** Each bolt head's height as a share of a plate's thickness. */
const HEAD: number = 0.7;

/** The widest slice of a grip nearest the other: its distance and its width. */
const NEAREST = { out: 1.05, size: 1 } as const;

/** Where a stem is cut, as a share of the blades' length. */
const THROAT: number = 0.35;

/**
 * Bypass pruning shears lying flat with the pivot at the origin.
 *
 * Each half is one steel plate, blade before the pivot and tang behind it, with
 * a thick grip on the tang's end. The two plates lie one on the other and slide
 * past each other, so nothing thicker than a plate stands near the pivot. Each
 * handle lies on the other side of the pivot from its blade, so a positive
 * `pivot` turn spreads both.
 */
export function createPruningShears(
  params: AutoMovieArchetypeGardenTool.IPruningShearsParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = { dimension: "handleLength" } as const;
  const gripLength = { dimension: "gripLength" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const handleThickness = { dimension: "handleThickness" } as const;
  const spread = { dimension: "handleSpread" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const thickness = { dimension: "bladeThickness" } as const;
  const opening = { dimension: "opening" } as const;
  const mass = { dimension: "mass" } as const;

  const middle = scaled(0.5, handleThickness);
  const tangLength = difference(handleLength, gripLength);
  const halfTang = scaled(TANG, handleWidth);

  /** A blade corner, as shares of the blade's length and width. */
  const edge = (forward: number, across: number): Corner => ({
    x: scaled(forward, bladeLength),
    y: scaled(across, bladeWidth),
  });
  /** A tang corner: a share of its length back, on its outer or inner side. */
  const tang = (back: number, side: 1 | -1, rim: 1 | -1): Corner => ({
    x: scaled(-back, tangLength),
    y: scaled(side, sum(scaled(back, spread), scaled(rim, halfTang))),
  });
  // Both outlines run counterclockwise, X forward and Y to the left (+X).
  const upperOutline: readonly Corner[] = [
    tang(1, -1, 1),
    tang(0.6, -1, 1),
    tang(0.3, -1, 1),
    edge(0, -0.4),
    edge(0.15, -0.24),
    edge(0.35, -0.17),
    edge(0.6, -0.12),
    edge(0.82, -0.02),
    edge(1, TIP),
    edge(0.85, 0.42),
    edge(0.62, 0.6),
    edge(0.35, 0.68),
    edge(0.12, 0.62),
    edge(-0.06, 0.45),
    tang(0.6, -1, -1),
    tang(1, -1, -1),
  ];
  const lowerOutline: readonly Corner[] = [
    tang(1, 1, -1),
    tang(0.6, 1, -1),
    edge(-0.06, -0.45),
    edge(0.12, -0.56),
    edge(0.35, -0.54),
    edge(0.62, -0.42),
    edge(0.85, -0.22),
    edge(0.97, 0.06),
    edge(0.8, 0.02),
    edge(0.6, -0.04),
    edge(0.4, -0.02),
    edge(0.2, 0.12),
    edge(0, 0.4),
    tang(0.3, 1, 1),
    tang(0.6, 1, 1),
    tang(1, 1, 1),
  ];
  const plate = (
    name: string,
    outer: readonly Corner[],
    color: string,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "extrusion", outer, depth: thickness },
    color,
    density: STEEL_DENSITY,
    surface: "steel",
  });
  const lay = (
    name: string,
    bottom: Value,
  ): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: null,
      offset: { y: bottom },
      facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    child: { part: name, align: { z: "min" } },
  });
  const grip = (
    name: "lowerHandle" | "upperHandle",
    side: 1 | -1,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "loft",
      outer: (
        [
          { back: 1, size: 0.75, out: 0.95 },
          { back: 0.88, size: 1, out: 1.05 },
          { back: 0.45, size: 0.95, out: 1.18 },
          { back: 0.12, ...NEAREST },
          { back: 0, size: 0.75, out: 1 },
        ] as const
      ).map(({ back, size, out }) =>
        chamferedSection<Dimension>(
          "xy",
          scaled(-1, sum(tangLength, scaled(back, gripLength))),
          scaled(0.5 * size, handleWidth),
          scaled(size, middle),
          scaled(CUT * size, handleThickness),
          { x: scaled(side * out, spread), other: middle },
        ),
      ),
    },
    color: "#c8432b",
  });
  const hold = (
    name: "lowerHandle" | "upperHandle",
    side: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    kind: "handle",
    symmetry: "none",
    at: {
      part: name,
      align: { y: "center", z: "center" },
      offset: { x: scaled(1.15 * side, spread) },
      axes: "model",
      facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "power",
    aperture: handleWidth,
    length: gripLength,
  });
  const boltHead = (
    name: string,
    bottom: Value,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "tube",
      segments: 16,
      stations: [
        { y: bottom, outer: scaled(0.24, bladeWidth) },
        {
          y: sum(bottom, scaled(HEAD, thickness)),
          outer: scaled(0.24, bladeWidth),
        },
      ],
    },
    color: "#55595e",
    density: STEEL_DENSITY,
    surface: "steel",
  });

  return {
    type: "model",
    location,
    id: id ?? "pruningShears",
    name: "pruning shears",
    draw: {
      family: "gardenTool",
      units: GARDEN_TOOLS_UNITS,
      seed,
      fixed,
      bands: GARDEN_TOOLS_BANDS.pruningShears,
      choices: {
        kind: { value: "pruningShears", options: GARDEN_TOOLS_OPTIONS },
      },
      // @todo Waits for the engine's statement that parts stay clear of one
      // another in every position of their joints. Then it replaces the rows on
      // the grips, the plates and the bolt.
      constraints: [
        {
          terms: { handleLength: 1, gripLength: -1, bladeWidth: -1 },
          minimum: 0,
          reason: "The thick grips stay behind the blades' sweep.",
        },
        {
          terms: {
            handleSpread: NEAREST.out,
            handleWidth: -0.5 * NEAREST.size,
          },
          minimum: 0,
          reason: "The two grips stand apart along their whole length.",
        },
        {
          terms: { handleWidth: 0.5, handleThickness: -CUT },
          minimum: 0,
          reason: "The grip is wide enough for its cut corners.",
        },
        {
          terms: { handleThickness: 0.5, bladeThickness: -1 - HEAD },
          minimum: 0,
          reason: "The plates and the bolt lie within the grips' thickness.",
        },
      ],
    },
    parts: [
      plate("lowerBlade", lowerOutline, "#9aa1a7"),
      plate("upperBlade", upperOutline, "#c4c9ce"),
      grip("lowerHandle", 1),
      grip("upperHandle", -1),
      boltHead("bolt", sum(middle, thickness)),
      boltHead("nut", difference(middle, scaled(1 + HEAD, thickness))),
    ],
    connections: [
      lay("lowerBlade", difference(middle, thickness)),
      lay("upperBlade", middle),
    ],
    joints: [
      {
        id: "pivot",
        kind: "hinge",
        at: { part: null, offset: { y: middle } },
        travel: opening,
        carries: ["upperBlade", "upperHandle"],
      },
    ],
    sites: [
      hold("lowerHandle", 1),
      hold("upperHandle", -1),
      {
        id: "blade",
        kind: "socket",
        at: {
          part: "upperBlade",
          offset: { x: scaled(TIP, bladeWidth), z: bladeLength },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "cut",
        kind: "socket",
        at: {
          part: null,
          offset: { y: middle, z: scaled(THROAT, bladeLength) },
        },
      },
    ],
    stands: true,
    physics: { mass, material: "steel" },
  };
}
