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
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { WOODWORKING_TOOLS_BUILDS } from "./WOODWORKING_TOOLS_BUILDS";
import { WOODWORKING_TOOLS_COLORS } from "./WOODWORKING_TOOLS_COLORS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";

/**
 * A retractable measuring tape standing on its narrow side, its mouth at the
 * bottom of its `+Z` front.
 *
 * The blade is drawn as `leaves` lying one on another inside the case, each
 * sliding out by its own share of the draw, so it runs on from the mouth to the
 * hook at every length. The lock button sinks in its slot on top, and the pressed
 * button holds the blade where it is.
 */
export function createMeasuringTape(
  params: AutoMovieArchetypeWoodworkingTool.IMeasuringTapeParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, leaves, colors, build: made, ...fixed } = params;
  const { back, button } = { ...WOODWORKING_TOOLS_BUILDS.measuringTape, ...made };
  const painted = { ...WOODWORKING_TOOLS_COLORS, ...colors };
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
  const innerTop = difference(caseHeight, wall);
  const frontCorner = difference(caseLength, cornerLength);
  const cornerLow = cornerHeight;
  const cornerHigh = difference(caseHeight, cornerHeight);
  const mouthLow = difference(hookDrop, bladeThickness);
  const mouthHigh = sum(
    sum(hookDrop, bladeCurve),
    scaled(leaves + 1, bladeThickness),
  );
  const slotBack = difference(lockCenter, scaled(0.5 * button.slot, lockLength));
  const slotFront = sum(lockCenter, scaled(0.5 * button.slot, lockLength));
  const buttonHalf = scaled(0.5 * button.width, innerWidth);
  /** The round back of the case, from its flat bottom to its flat top. */
  const round: readonly Corner[] = back.map(({ along, up }) => ({
    x: scaled(along, caseLength),
    y: scaled(up, caseHeight),
  }));
  /** The case's side view, Z forward along X, from its back round its top. */
  const side: readonly Corner[] = [
    ...round,
    { x: frontCorner, y: caseHeight },
    { x: caseLength, y: cornerHigh },
    { x: caseLength, y: cornerLow },
    { x: frontCorner, y: 0 },
  ];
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

  const cheek = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "extrusion", outer: side, depth: wall },
    color: painted.case,
    density: MATERIAL_DENSITIES.abs,
  });
  /** The case's wall between its cheeks along one run of the side view. */
  const rim = (
    name: string,
    outer: readonly Corner[],
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "extrusion",
      outer,
      wall: { thickness: wall, open: true },
      depth: innerWidth,
    },
    color: painted.case,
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
            lockLength: -0.5 * button.slot,
          },
          minimum: 0,
          reason: "The lock button ends before the case's front corner.",
        },
        {
          terms: { lockPlace: 1, caseLength: -back.at(-1)!.along, lockLength: -0.5 * button.slot },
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
      cheek("caseLeft"),
      cheek("caseRight"),
      // From the mouth up the front to the lock button's slot.
      rim("caseFront", [
        { x: caseLength, y: mouthHigh },
        { x: caseLength, y: cornerHigh },
        { x: frontCorner, y: caseHeight },
        { x: slotFront, y: caseHeight },
      ]),
      // From the slot round the back and the bottom to the mouth.
      rim("caseBack", [
        { x: slotBack, y: caseHeight },
        ...[...round].reverse(),
        { x: frontCorner, y: 0 },
        { x: caseLength, y: cornerLow },
        { x: caseLength, y: mouthLow },
      ]),
      ...order.map(
        (i): Node<IAutoMovieModelElement> => ({
          id: `leaf${i}`,
          shape: {
            type: "extrusion",
            outer: bladeOutline,
            depth: leafLength,
          },
          color: painted.tape,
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
        color: painted.hook,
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
              scaled(button.edge, lockLength),
            ),
            chamferedSection(
              "xz",
              wall,
              buttonHalf,
              scaled(0.5, lockLength),
              scaled(button.edge, lockLength),
            ),
            chamferedSection(
              "xz",
              sum(wall, buttonRise),
              scaled(button.topWidth, buttonHalf),
              scaled(button.topLength / 2, lockLength),
              scaled(button.edge, lockLength),
            ),
          ],
        },
        color: painted.button,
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
        kind: "slider",
        axis: PRESSED,
        at: { part: "lockButton", align: { y: "max" } },
        travel: lockTravel,
        carries: ["lockButton"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "bladeLockPush",
        at: { part: "lockButton", align: { y: "max" } },
        width: scaled(2 * button.topWidth, buttonHalf),
        depth: scaled(button.topLength, lockLength),
      },
      {
        id: "caseGrip",
        symmetry: "half",
        at: {
          part: "caseLeft",
          align: { x: "center", y: "center", z: "min" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: caseWidth,
        length: caseLength,
      },
      {
        id: "hookTip",
        at: {
          part: "hook",
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ]),
    rig: {
      couplings: [
        {
          type: "latch",
          id: "bladeCatch",
          locked: { of: "bladeExtension" },
          by: { of: "bladeLock" },
          free: { least: 0, most: 0 },
        },
      ],
    },
    physics: { mass, material: "plastic" },
  };
}
type Affordance = AutoMovieArchetypeWoodworkingTool.Affordance;
type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
