import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { add, chamferedXY, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

type Affordance = AutoMovieArchetypeGardenTool.Affordance;
type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/**
 * Bypass pruning shears lying flat with the pivot at the origin.
 *
 * The lower blade lies under the upper one, and each handle lies on the other
 * side of the pivot from its blade, so a positive `pivot` turn spreads both.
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
  const handleSpread = { dimension: "handleSpread" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const thickness = { dimension: "bladeThickness" } as const;
  const opening = { dimension: "opening" } as const;
  const mass = { dimension: "mass" } as const;

  const halfHandle = mul(0.5, handleWidth);
  const back = mul(-1, handleLength);
  const bend = sub(gripLength, handleLength);
  const handle = (side: 1 | -1, bottom: Value): readonly (readonly Point[])[] =>
    [
      [mul(side, handleSpread), back] as const,
      [mul(side, handleSpread), bend] as const,
      [mul(side, halfHandle), 0] as const,
    ].map(([centerX, z]): readonly Point[] =>
      chamferedXY(centerX, handleWidth, bottom, handleThickness, z),
    );
  const section = (
    centerX: Value,
    width: Value,
    bottom: Value,
    z: Value,
  ): readonly Point[] => [
    { x: sub(centerX, mul(0.5, width)), y: bottom, z },
    { x: add(centerX, mul(0.5, width)), y: bottom, z },
    { x: add(centerX, mul(0.5, width)), y: add(bottom, thickness), z },
    { x: sub(centerX, mul(0.5, width)), y: add(bottom, thickness), z },
  ];
  const blade = (side: 1 | -1, bottom: Value): readonly (readonly Point[])[] => {
    const center = mul(0.25 * side, bladeWidth);
    return [
      section(center, bladeWidth, bottom, 0),
      section(center, bladeWidth, bottom, mul(0.55, bladeLength)),
      section(center, mul(0.25, bladeWidth), bottom, bladeLength),
    ];
  };
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "lowerBlade",
      shape: { type: "loft", outer: blade(-1, 0) },
      color: "#a9b0b6",
    },
    {
      id: "upperBlade",
      shape: { type: "loft", outer: blade(1, thickness) },
      color: "#c4c9ce",
    },
    {
      id: "lowerHandle",
      shape: { type: "loft", outer: handle(1, 0) },
      color: "#c8432b",
    },
    {
      id: "upperHandle",
      shape: { type: "loft", outer: handle(-1, thickness) },
      color: "#c8432b",
    },
    {
      id: "rivet",
      shape: {
        type: "tube",
        segments: 16,
        stations: [
          { y: mul(2, thickness), outer: mul(0.25, bladeWidth) },
          { y: mul(3, thickness), outer: mul(0.2, bladeWidth) },
        ],
      },
      color: "#55595e",
    },
  ];
  const grip = (
    idOf: "lowerHandle" | "upperHandle",
    side: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: idOf,
    kind: "handle",
    symmetry: "half",
    at: {
      part: idOf,
      align: { y: "center", z: "min" },
      offset: {
        x: mul(side, handleSpread),
        z: mul(0.5, gripLength),
      },
      axes: "model",
      facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "power",
    aperture: handleWidth,
    length: gripLength,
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
      constraints: [
        {
          terms: { handleLength: 1, gripLength: -1 },
          minimum: 0,
          reason: "The straight grip lies within the handle.",
        },
        {
          terms: { handleSpread: 1, handleWidth: -0.5 },
          minimum: 0,
          reason: "The two handles stand apart at their ends.",
        },
        {
          terms: { handleWidth: 1, handleThickness: -0.48 },
          minimum: 0,
          reason: "The handle is wide enough for its cut corners.",
        },
      ],
    },
    parts,
    joints: [
      {
        id: "pivot",
        kind: "hinge",
        at: { part: null, offset: { y: thickness } },
        travel: opening,
        carries: ["upperBlade", "upperHandle"],
      },
    ],
    sites: [
      grip("lowerHandle", 1),
      grip("upperHandle", -1),
      {
        id: "blade",
        kind: "surface",
        direction: "along",
        symmetry: "none",
        at: {
          part: "upperBlade",
          align: { x: "center", y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    stands: true,
    physics: {
      mass,
      material: "steel",
    },
  };
}
