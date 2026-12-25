import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { RETAIL_CHECKOUT_COLORS } from "./RETAIL_CHECKOUT_COLORS";
import { drawRetailCheckout } from "./drawRetailCheckout";

/** A pistol-grip barcode scanner: tapered head, scan window, leaning grip, foot and trigger. */
export function createBarcodeScannerArchetype(
  params: AutoMovieArchetypeRetailCheckout.IBarcodeScannerParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRetailCheckout.Affordance,
  AutoMovieArchetypeRetailCheckout.Dimension
> {
  const painted = { ...RETAIL_CHECKOUT_COLORS, ...params.colors };
  const headWidth = { dimension: "headWidth" } as const;
  const headBackWidth = { dimension: "headBackWidth" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const headDepth = { dimension: "headDepth" } as const;
  const headChamfer = { dimension: "headChamfer" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const handleDepth = { dimension: "handleDepth" } as const;
  const handleLean = { dimension: "handleLean" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const footDiameter = { dimension: "footDiameter" } as const;
  const triggerWidth = { dimension: "triggerWidth" } as const;
  const triggerHeight = { dimension: "triggerHeight" } as const;
  const triggerDepth = { dimension: "triggerDepth" } as const;
  const windowWidth = { dimension: "windowWidth" } as const;
  const windowHeight = { dimension: "windowHeight" } as const;
  const halfFoot = { operator: "/", left: footDiameter, right: 2 } as const;
  const halfHeadDepth = { operator: "/", left: headDepth, right: 2 } as const;
  const footZ = { operator: "*", left: -1, right: handleLean } as const;
  const handleTopY = {
    operator: "+",
    left: footHeight,
    right: handleLength,
  } as const;
  const section = (
    width: Quantity,
    z: Quantity,
  ): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, Dimension>[] => {
    const half = { operator: "/", left: width, right: 2 } as const;
    const inner = { operator: "-", left: half, right: headChamfer } as const;
    const upper = {
      operator: "-",
      left: headHeight,
      right: headChamfer,
    } as const;
    const negativeHalf = { operator: "*", left: -1, right: half } as const;
    const negativeInner = { operator: "*", left: -1, right: inner } as const;
    return [
      { x: negativeInner, y: 0, z },
      { x: inner, y: 0, z },
      { x: half, y: headChamfer, z },
      { x: half, y: upper, z },
      { x: inner, y: headHeight, z },
      { x: negativeInner, y: headHeight, z },
      { x: negativeHalf, y: upper, z },
      { x: negativeHalf, y: headChamfer, z },
    ];
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "retailCheckout",
    name: "barcode scanner",
    draw: drawRetailCheckout(params, seed),
    parts: [
      {
        id: "foot",
        shape: {
          type: "strut",
          radius: halfFoot,
          from: { part: null, offset: { z: footZ } },
          to: { part: null, offset: { y: footHeight, z: footZ } },
        },
        color: painted.foot,
      },
      {
        id: "handle",
        shape: {
          type: "oval",
          across: { operator: "/", left: handleWidth, right: 2 },
          along: { operator: "/", left: handleDepth, right: 2 },
          from: { part: null, offset: { y: footHeight, z: footZ } },
          to: { part: null, offset: { y: handleTopY } },
        },
        color: painted.handle,
      },
      {
        id: "head",
        shape: {
          type: "loft",
          outer: [
            section(headBackWidth, { operator: "*", left: -1, right: halfHeadDepth }),
            section(headWidth, halfHeadDepth),
          ],
        },
        color: painted.head,
      },
      {
        id: "window",
        shape: {
          type: "box",
          width: windowWidth,
          height: windowHeight,
          depth: { dimension: "windowThickness" },
        },
        surface: "glass",
        color: painted.window,
      },
      {
        id: "trigger",
        // A lever with a hollow front, its bulge toward `+Z` after the turn.
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: 0 },
            { x: triggerDepth, y: 0 },
            {
              x: { operator: "/", left: triggerDepth, right: 2 },
              y: { operator: "*", left: -0.5, right: triggerHeight },
            },
            { x: triggerDepth, y: { operator: "*", left: -1, right: triggerHeight } },
            { x: 0, y: { operator: "*", left: -1, right: triggerHeight } },
          ],
          depth: triggerWidth,
        },
        color: painted.trigger,
      },
    ],
    connections: [
      {
        parent: {
          part: "handle",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: { part: "head", align: { x: "center", y: "center", z: "max" } },
        child: { part: "window", align: { x: "center", y: "center", z: "min" } },
      },
      {
        parent: {
          part: "handle",
          align: { x: "center", y: "max", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: {
          part: "trigger",
          align: { x: "min", y: "max", z: "center" },
          turn: { y: 90 },
        },
      },
    ],
    // The leaning handle's flat foot end dips into the vertical foot.
    fits: [
      {
        parts: ["foot", "handle"],
        depth: { operator: "/", left: handleDepth, right: 2 },
      },
    ],
    relations: [
      { type: "on", things: ["window"], of: "head" },
      // The scanner stands on its foot, and the trigger hangs free beside it.
      { type: "above", things: ["trigger"] },
      { type: "apart", things: ["trigger"], from: ["foot"] },
    ],
    joints: [
      {
        id: "trigger",
        kind: "slider",
        axis: PRESSED,
        label: "trigger",
        at: {
          part: "trigger",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: { dimension: "triggerTravel" },
        carries: ["trigger"],
        rides: null,
      },
    ],
    sites: touching([
      // The finger rests in the lever's hollow front, between its two horns.
      {
        id: "triggerPush",
        at: {
          part: "trigger",
          align: { x: "center", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: triggerWidth,
        depth: triggerHeight,
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: handleDepth,
        length: handleLength,
      },
      {
        id: "scanWindow",
        at: {
          part: "window",
          align: { x: "center", y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: windowWidth,
        depth: windowHeight,
      },
      {
        id: "mount",
        at: {
          part: "foot",
          align: { x: "center", y: "min", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: footDiameter,
        depth: footDiameter,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}
type Dimension = AutoMovieArchetypeRetailCheckout.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
