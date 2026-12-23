import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { WOODWORKING_TOOLS_BANDS } from "./WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";

type Affordance = AutoMovieArchetypeWoodworkingTool.Affordance;
type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

const CASE: string = "#d7b52c";

/** The slot round the lock button, as a share of the button's length. */
const SLOT: number = 1.04;

/**
 * A retractable measuring tape standing on its narrow side, its mouth at the
 * bottom of its `+Z` front.
 *
 * The blade is drawn as `leaves` lying one on another inside the case, each
 * sliding out by its own share of the draw, so it runs on from the mouth to the
 * hook at every length. The lock button sinks in its slot on top.
 */
export function createMeasuringTape(
  params: AutoMovieArchetypeWoodworkingTool.IMeasuringTapeParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, leaves, ...fixed } = params;
  const caseLength = { dimension: "caseLength" } as const;
  const caseWidth = { dimension: "caseWidth" } as const;
  const caseHeight = { dimension: "caseHeight" } as const;
  const wall = { dimension: "caseWall" } as const;
  const cornerLength = { dimension: "cornerLength" } as const;
  const cornerHeight = { dimension: "cornerHeight" } as const;
  const leafLength = { dimension: "leafLength" } as const;
  const travel = { dimension: "travel" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const bladeThickness = { dimension: "bladeThickness" } as const;
  const bladeCurve = { dimension: "bladeCurve" } as const;
  const hookDrop = { dimension: "hookDrop" } as const;
  const hookThickness = { dimension: "hookThickness" } as const;
  const lockCenter = { dimension: "lockPlace" } as const;
  const lockLength = { dimension: "lockLength" } as const;
  const buttonRise = { dimension: "buttonRise" } as const;
  const lockTravel = { dimension: "lockTravel" } as const;
  const mass = { dimension: "mass" } as const;

  const halfWidth = scaled(0.5, caseWidth);
  const halfBlade = scaled(0.5, bladeWidth);
  const innerWidth = difference(caseWidth, scaled(2, wall));
  const innerFront = difference(caseLength, wall);
  const innerTop = difference(caseHeight, wall);
  const frontCorner = difference(caseLength, cornerLength);
  const cornerLow = cornerHeight;
  const cornerHigh = difference(caseHeight, cornerHeight);
  const mouthLow = difference(hookDrop, bladeThickness);
  const mouthHigh = sum(
    sum(hookDrop, bladeCurve),
    scaled(leaves + 1, bladeThickness),
  );
  const slotBack = difference(lockCenter, scaled(0.5 * SLOT, lockLength));
  const slotFront = sum(lockCenter, scaled(0.5 * SLOT, lockLength));
  const buttonHalf = scaled(0.48, innerWidth);
  const corner = (along: number, up: number): Corner => ({
    x: scaled(along, caseLength),
    y: scaled(up, caseHeight),
  });
  /** The case's side view, Z forward along X, from its back round its top. */
  const side: readonly Corner[] = [
    corner(0.2, 0),
    corner(0.05, 0.14),
    corner(0, 0.5),
    corner(0.05, 0.86),
    corner(0.2, 1),
    { x: frontCorner, y: caseHeight },
    { x: caseLength, y: cornerHigh },
    { x: caseLength, y: cornerLow },
    { x: frontCorner, y: 0 },
  ];
  // @todo The inner outline is moved inward by hand, with shares of the wall,
  // because an extrusion's outline cannot be another one offset inward by a
  // thickness. That offset replaces `inward` and the inner points of
  // `caseFront` and `caseBack`.
  const inward = (along: number, up: number): Corner => ({
    x: sum(scaled(along, caseLength), wall),
    y: scaled(up, caseHeight),
  });
  const bladeRow = (rise: Value): readonly Corner[] => [
    { x: scaled(-1, halfBlade), y: sum(bladeCurve, rise) },
    { x: scaled(-0.5, halfBlade), y: sum(scaled(0.25, bladeCurve), rise) },
    { x: 0, y: rise },
    { x: scaled(0.5, halfBlade), y: sum(scaled(0.25, bladeCurve), rise) },
    { x: halfBlade, y: sum(bladeCurve, rise) },
  ];
  const bladeOutline: readonly Corner[] = [
    ...bladeRow(0),
    ...[...bladeRow(bladeThickness)].reverse(),
  ];
  const sideView = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;

  const shell = (
    name: string,
    outer: readonly Corner[],
    depth: Value,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "extrusion", outer, depth },
    color: CASE,
    density: MATERIAL_DENSITIES.abs,
  });
  const hang = (
    name: string,
    x: Value,
    align: "min" | "center" | "max",
  ): Node<IAutoMovieModelConnection> => ({
    parent: { part: null, offset: { x }, facing: sideView },
    child: { part: name, align: { z: align } },
  });
  const order: readonly number[] = Array.from({ length: leaves }, (_, i) => i);
  // The hook's leaf lies lowest, and each leaf before it one thickness higher.
  const draw = {
    kind: "slider",
    at: {
      part: null,
      offset: { y: hookDrop, z: caseLength },
      facing: sideView,
    },
  } as const;

  return {
    type: "model",
    location,
    id: id ?? "measuringTape",
    name: "measuring tape",
    draw: {
      family: "woodworkingTool",
      units: WOODWORKING_TOOLS_UNITS,
      seed,
      fixed,
      bands: WOODWORKING_TOOLS_BANDS.measuringTape,
      choices: {
        kind: { value: "measuringTape", options: WOODWORKING_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: { leafLength: leaves, travel: -1 },
          minimum: 0,
          reason: "The drawn blade's leaves still overlap.",
        },
        {
          terms: { caseLength: 1, caseWall: -1, leafLength: -1 },
          minimum: 0,
          reason: "The wound blade's leaves lie in the case.",
        },
        {
          terms: { buttonRise: 1, lockTravel: -1 },
          minimum: 0,
          reason: "The pressed lock button does not sink below the case top.",
        },
        {
          terms: { caseWidth: 1, caseWall: -2, bladeWidth: -1 },
          minimum: 0,
          reason: "The blade lies between the case's sides.",
        },
        {
          terms: {
            caseLength: 1,
            cornerLength: -1,
            lockPlace: -1,
            lockLength: -0.5 * SLOT,
          },
          minimum: 0,
          reason: "The lock button ends before the case's front corner.",
        },
        {
          terms: { lockPlace: 1, caseLength: -0.2, lockLength: -0.5 * SLOT },
          minimum: 0,
          reason: "The lock button starts on the flat of the case's top.",
        },
        {
          terms: { hookDrop: 1, bladeThickness: -1, cornerHeight: -1 },
          minimum: 0,
          reason: "The mouth opens above the case's lower corner.",
        },
        {
          terms: {
            caseHeight: 1,
            cornerHeight: -1,
            hookDrop: -1,
            bladeCurve: -1,
            bladeThickness: -leaves - 1,
          },
          minimum: 0,
          reason: "The mouth opens below the case's upper corner.",
        },
      ],
    },
    parts: [
      shell("caseLeft", side, wall),
      shell("caseRight", side, wall),
      shell(
        "caseFront",
        [
          { x: caseLength, y: mouthHigh },
          { x: caseLength, y: cornerHigh },
          { x: frontCorner, y: caseHeight },
          { x: slotFront, y: caseHeight },
          { x: slotFront, y: innerTop },
          { x: difference(frontCorner, scaled(0.3, wall)), y: innerTop },
          { x: innerFront, y: difference(cornerHigh, scaled(0.3, wall)) },
          { x: innerFront, y: mouthHigh },
        ],
        innerWidth,
      ),
      shell(
        "caseBack",
        [
          { x: slotBack, y: caseHeight },
          corner(0.2, 1),
          corner(0.05, 0.86),
          corner(0, 0.5),
          corner(0.05, 0.14),
          corner(0.2, 0),
          { x: frontCorner, y: 0 },
          { x: caseLength, y: cornerLow },
          { x: caseLength, y: mouthLow },
          { x: innerFront, y: mouthLow },
          { x: innerFront, y: sum(cornerLow, scaled(0.3, wall)) },
          { x: difference(frontCorner, scaled(0.3, wall)), y: wall },
          { x: sum(scaled(0.2, caseLength), scaled(0.5, wall)), y: wall },
          inward(0.05, 0.16),
          inward(0, 0.5),
          inward(0.05, 0.84),
          { x: sum(scaled(0.2, caseLength), scaled(0.5, wall)), y: innerTop },
          { x: slotBack, y: innerTop },
        ],
        innerWidth,
      ),
      ...order.map(
        (i): Node<IAutoMovieModelElement> => ({
          id: `leaf${i}`,
          shape: {
            type: "extrusion",
            outer: bladeOutline,
            depth: leafLength,
          },
          color: "#e8c93a",
          density: MATERIAL_DENSITIES.steel,
          surface: "steel",
        }),
      ),
      {
        id: "hook",
        shape: {
          type: "box",
          width: bladeWidth,
          height: sum(sum(hookDrop, bladeCurve), bladeThickness),
          depth: hookThickness,
        },
        color: "#b9bec4",
        density: MATERIAL_DENSITIES.steel,
        surface: "steel",
      },
      {
        id: "lockButton",
        shape: {
          type: "loft",
          outer: [
            chamferedSection(
              "xz",
              0,
              buttonHalf,
              scaled(0.5, lockLength),
              scaled(0.1, lockLength),
            ),
            chamferedSection(
              "xz",
              wall,
              buttonHalf,
              scaled(0.5, lockLength),
              scaled(0.1, lockLength),
            ),
            chamferedSection(
              "xz",
              sum(wall, buttonRise),
              scaled(0.8, buttonHalf),
              scaled(0.42, lockLength),
              scaled(0.1, lockLength),
            ),
          ],
        },
        color: "#2f3338",
        density: MATERIAL_DENSITIES.abs,
      },
    ],
    connections: [
      // The side view's own Z runs along -X, so its least end is the left face.
      hang("caseLeft", halfWidth, "min"),
      hang("caseRight", scaled(-1, halfWidth), "max"),
      hang("caseFront", 0, "center"),
      hang("caseBack", 0, "center"),
      ...order.map(
        (i): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: {
              y: sum(hookDrop, scaled(leaves - 1 - i, bladeThickness)),
              z: caseLength,
            },
          },
          child: { part: `leaf${i}`, align: { y: "min", z: "max" } },
        }),
      ),
      {
        parent: { part: null, offset: { z: caseLength } },
        child: { part: "hook", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: innerTop, z: lockCenter } },
        child: { part: "lockButton", align: { y: "min" } },
      },
    ],
    joints: [
      {
        ...draw,
        id: "bladeExtension",
        travel,
        carries: [`leaf${leaves - 1}`, "hook"],
      },
      ...order.slice(0, -1).map(
        (i): Node<IAutoMovieModelJoint<Affordance>> => ({
          ...draw,
          id: `leaf${i}`,
          follows: {
            type: "ratio",
            id: "bladeExtension",
            ratio: (i + 1) / leaves,
          },
          carries: [`leaf${i}`],
        }),
      ),
      {
        id: "bladeLock",
        kind: "button",
        at: { part: "lockButton", align: { y: "max" } },
        travel: lockTravel,
        carries: ["lockButton"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "bladeLockPad",
        kind: "surface",
        at: { part: "lockButton", align: { y: "max" } },
        width: scaled(1.6, buttonHalf),
        depth: scaled(0.84, lockLength),
      },
      {
        id: "caseGrip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "caseLeft",
          align: { x: "center", y: "center", z: "min" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: caseWidth,
        length: caseLength,
      },
      {
        id: "hookTip",
        kind: "hook",
        at: {
          part: "hook",
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
