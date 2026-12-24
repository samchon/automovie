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
import { touching } from "../contact-surfaces/touching";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_COLORS } from "./GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

type Affordance = AutoMovieArchetypeGardenTool.Affordance;
type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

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
  const { kind: _kind, location, id, form: given, colors, ...fixed } = params;
  const form = { ...GARDEN_TOOLS_FORMS.pruningShears, ...given };
  const color = { ...GARDEN_TOOLS_COLORS.pruningShears, ...colors };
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

  // The grips lie on the floor with their thickest place, half of it above and
  // half below the plane that the two plates share.
  const middle = scaled(
    0.5 * Math.max(...form.grip.map(({ size }) => size)),
    handleThickness,
  );
  const tangLength = difference(handleLength, gripLength);
  const halfTang = scaled(form.tang, handleWidth);

  /** A blade corner, from shares of the blade's length and width. */
  const corner = ({
    along,
    across,
  }: AutoMovieArchetypeGardenTool.IBladePoint): Corner => ({
    x: scaled(along, bladeLength),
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
    tang(form.tangOuter, -1, 1),
    ...form.edge.map(corner),
    corner({ along: 1, across: form.tip }),
    ...form.spine.map(corner),
    tang(form.tangInner, -1, -1),
    tang(1, -1, -1),
  ];
  const lowerOutline: readonly Corner[] = [
    tang(1, 1, -1),
    tang(form.tangInner, 1, -1),
    ...form.hook.map(corner),
    tang(form.tangOuter, 1, 1),
    tang(1, 1, 1),
  ];
  const plate = (
    name: string,
    outer: readonly Corner[],
    paint: string,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "extrusion", outer, depth: thickness },
    color: paint,
    density: form.steelDensity,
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
      outer: form.grip.map(({ back, size, out }) =>
        chamferedSection<Dimension>(
          "xy",
          scaled(-1, sum(tangLength, scaled(back, gripLength))),
          scaled(0.5 * size, handleWidth),
          scaled(0.5 * size, handleThickness),
          scaled(form.gripCut * size, handleThickness),
          { x: scaled(side * out, spread), other: middle },
        ),
      ),
    },
    color: color.grip,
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
      offset: { x: scaled(form.gripHold * side, spread) },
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
      stations: [
        { y: bottom, outer: scaled(0.5 * form.bolt, bladeWidth) },
        {
          y: sum(bottom, scaled(form.boltHead, thickness)),
          outer: scaled(0.5 * form.bolt, bladeWidth),
        },
      ],
    },
    color: color.bolt,
    density: form.steelDensity,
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
      constraints: [
        // @todo Waits for a relation the engine reads through a joint's whole
        // travel. Then the grips stay `apart` from the other half's blade in
        // every position of the pivot, and this row leaves.
        {
          terms: { handleLength: 1, gripLength: -1, bladeWidth: -1 },
          minimum: 0,
          reason: "The thick grips stay behind the blades' sweep.",
        },
        {
          terms: { handleWidth: 0.5, handleThickness: -form.gripCut },
          minimum: 0,
          reason: "The grip is wide enough for its cut corners.",
        },
        {
          terms: { handleThickness: 0.5 - form.gripCut },
          minimum: 0,
          reason: "The grip is thick enough for its cut corners.",
        },
      ],
    },
    relations: [
      { type: "apart", things: ["lowerHandle"], from: ["upperHandle"] },
      { type: "apart", things: ["lowerHandle"], from: ["upperBlade"] },
      { type: "apart", things: ["upperHandle"], from: ["lowerBlade"] },
      { type: "above", things: ["lowerBlade", "nut"] },
    ],
    parts: [
      plate("lowerBlade", lowerOutline, color.fixedBlade),
      plate("upperBlade", upperOutline, color.turningBlade),
      grip("lowerHandle", 1),
      grip("upperHandle", -1),
      boltHead("bolt", sum(middle, thickness)),
      boltHead("nut", difference(middle, scaled(1 + form.boltHead, thickness))),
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
    sites: touching([
      hold("lowerHandle", 1),
      hold("upperHandle", -1),
      {
        id: "blade",
        kind: "socket",
        at: {
          part: "upperBlade",
          offset: { x: scaled(form.tip, bladeWidth), z: bladeLength },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "cut",
        kind: "socket",
        at: {
          part: null,
          offset: { y: middle, z: scaled(form.throat, bladeLength) },
        },
      },
    ]),
    physics: { mass, material: "steel" },
  };
}
