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
import { GARDEN_TOOLS_COLORS } from "./GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { shearGripHeight } from "./shearGripHeight";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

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
  const middle = shearGripHeight(form.grip);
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
    x: scaled(scaled<never>(-1, back), tangLength),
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
    name: "lowerGrip" | "upperGrip",
    side: 1 | -1,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "loft",
      outer: form.grip.map(({ back, size, out }) =>
        chamferedSection<Dimension>(
          "xy",
          scaled(-1, sum(tangLength, scaled(back, gripLength))),
          scaled(scaled<Dimension>(0.5, size), handleWidth),
          scaled(scaled<Dimension>(0.5, size), handleThickness),
          scaled(scaled<Dimension>(form.gripCut, size), handleThickness),
          { x: scaled(scaled<Dimension>(side, out), spread), other: middle },
        ),
      ),
    },
    color: color.grip,
  });
  const hold = (
    name: "lowerGrip" | "upperGrip",
    side: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    symmetry: "none",
    at: {
      part: name,
      align: { y: "center", z: "center" },
      offset: { x: scaled(scaled<Dimension>(form.gripHold, side), spread) },
      axes: "model",
      facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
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
        { y: bottom, outer: scaled(scaled<Dimension>(0.5, form.bolt), bladeWidth) },
        {
          y: sum(bottom, scaled(form.boltHead, thickness)),
          outer: scaled(scaled<Dimension>(0.5, form.bolt), bladeWidth),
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
      choices: {
        kind: { value: "pruningShears", options: GARDEN_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: { handleLength: 1, gripLength: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The grip leaves a tang behind the pivot.",
        },
        {
          terms: { handleWidth: 0.5, handleThickness: scaled<never>(-1, form.gripCut) },
          minimum: 0,
          reason: "The grip is wide enough for its cut corners.",
        },
        {
          terms: { handleThickness: difference<never>(0.5, form.gripCut) },
          minimum: 0,
          reason: "The grip is thick enough for its cut corners.",
        },
      ],
    },
    relations: [
      { type: "apart", things: ["lowerGrip"], from: ["upperGrip"] },
      { type: "apart", things: ["lowerGrip"], from: ["upperBlade"] },
      { type: "apart", things: ["upperGrip"], from: ["lowerBlade"] },
      { type: "above", things: ["lowerBlade", "nut"] },
    ],
    parts: [
      plate("lowerBlade", lowerOutline, color.fixedBlade),
      plate("upperBlade", upperOutline, color.turningBlade),
      grip("lowerGrip", 1),
      grip("upperGrip", -1),
      boltHead("bolt", sum(middle, thickness)),
      boltHead("nut", difference(middle, scaled(sum<Dimension>(1, form.boltHead), thickness))),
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
        carries: ["upperBlade", "upperGrip"],
      },
    ],
    sites: touching([
      hold("lowerGrip", 1),
      hold("upperGrip", -1),
      {
        id: "blade",
        at: {
          part: "upperBlade",
          offset: { x: scaled(form.tip, bladeWidth), z: bladeLength },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "cutEdge",
        at: {
          part: null,
          offset: { y: middle, z: scaled(form.throat, bladeLength) },
        },
      },
    ]),
    physics: { mass, material: "steel" },
  };
}
type Affordance = AutoMovieArchetypeGardenTool.Affordance;
type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
