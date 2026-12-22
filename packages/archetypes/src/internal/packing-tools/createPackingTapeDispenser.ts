import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { PACKING_TOOLS_BANDS } from "./PACKING_TOOLS_BANDS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

function add(left: Value, right: Value): Value {
  return { operator: "+", left, right };
}

function sub(left: Value, right: Value): Value {
  return { operator: "-", left, right };
}

function mul(left: number, right: Value): Value {
  return { operator: "*", left, right };
}

/** A chamfered rectangle in X and Z at one Y. */
function chamferedXZ(width: Value, depth: Value, y: Value): readonly Point[] {
  const halfWidth = mul(0.5, width);
  const halfDepth = mul(0.5, depth);
  const chamfer = mul(0.12, depth);
  const across = sub(halfWidth, chamfer);
  const along = sub(halfDepth, chamfer);
  return [
    { x: mul(-1, halfWidth), y, z: mul(-1, along) },
    { x: mul(-1, across), y, z: mul(-1, halfDepth) },
    { x: across, y, z: mul(-1, halfDepth) },
    { x: halfWidth, y, z: mul(-1, along) },
    { x: halfWidth, y, z: along },
    { x: across, y, z: halfDepth },
    { x: mul(-1, across), y, z: halfDepth },
    { x: mul(-1, halfWidth), y, z: along },
  ];
}

/** A chamfered rectangle in X and Y centred at one height and one Z. */
function chamferedXY(
  width: Value,
  height: Value,
  yCenter: Value,
  z: Value,
): readonly Point[] {
  const halfWidth = mul(0.5, width);
  const halfHeight = mul(0.5, height);
  const chamfer = mul(0.12, height);
  const across = sub(halfWidth, chamfer);
  const up = sub(halfHeight, chamfer);
  return [
    { x: mul(-1, halfWidth), y: add(yCenter, mul(-1, up)), z },
    { x: mul(-1, across), y: sub(yCenter, halfHeight), z },
    { x: across, y: sub(yCenter, halfHeight), z },
    { x: halfWidth, y: add(yCenter, mul(-1, up)), z },
    { x: halfWidth, y: add(yCenter, up), z },
    { x: across, y: add(yCenter, halfHeight), z },
    { x: mul(-1, across), y: add(yCenter, halfHeight), z },
    { x: mul(-1, halfWidth), y: add(yCenter, up), z },
  ];
}

/** A rectangle in X and Z at one Y, centred at one Z. */
function rectangleXZ(
  width: Value,
  depth: Value,
  y: Value,
  centerZ: Value,
): readonly Point[] {
  const halfWidth = mul(0.5, width);
  const halfDepth = mul(0.5, depth);
  const back = sub(centerZ, halfDepth);
  const front = add(centerZ, halfDepth);
  return [
    { x: mul(-1, halfWidth), y, z: back },
    { x: halfWidth, y, z: back },
    { x: halfWidth, y, z: front },
    { x: mul(-1, halfWidth), y, z: front },
  ];
}

/**
 * A desktop packing-tape dispenser along `+Z`.
 *
 * The base lies on the floor, the roll clears the base by `baseGap` and turns
 * on the axle about `+X`, and the tape lead runs from the top of the roll to
 * the serrated cutter at the front. The cheek, support, nose, tape and handle
 * proportions as shares of the declared dimensions are authored layout
 * choices.
 */
export function createPackingTapeDispenser(
  params: AutoMovieArchetypePackingTools.IPackingTapeDispenserParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const baseThickness = { dimension: "baseThickness" } as const;
  const baseGap = { dimension: "baseGap" } as const;
  const rollDiameter = { dimension: "rollDiameter" } as const;
  const rollWidth = { dimension: "rollWidth" } as const;
  const coreDiameter = { dimension: "coreDiameter" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const handClearance = { dimension: "handClearance" } as const;
  const tapeThickness = { dimension: "tapeThickness" } as const;
  const cutterWidth = { dimension: "cutterWidth" } as const;
  const cutterDepth = { dimension: "cutterDepth" } as const;
  const cutterThickness = { dimension: "cutterThickness" } as const;
  const mass = { dimension: "mass" } as const;

  const positive = (
    unit: "m" | "kg",
    reason: string,
  ): IAutoMovieModelLimit<Dimension> => ({
    required: true,
    unit,
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: reason,
  });
  const within = (
    maximum: Dimension,
    reason: string,
  ): IAutoMovieModelLimit<Dimension> => ({
    required: true,
    unit: "m",
    minimum: 0,
    maximum,
    open: "both",
    source: reason,
  });

  const halfLength = mul(0.5, length);
  const halfWidth = mul(0.5, width);
  const halfRoll = mul(0.5, rollDiameter);
  const halfCore = mul(0.5, coreDiameter);
  const halfBar = mul(0.5, handleDiameter);
  const halfRollWidth = mul(0.5, rollWidth);
  const cheek = mul(0.06, width);
  const innerCheek = sub(halfWidth, cheek);
  const rollCenterY = add(add(baseThickness, baseGap), halfRoll);
  const rollTop = add(rollCenterY, halfRoll);
  const rollCenterZ = mul(-0.05, length);
  const supportHeight = add(rollCenterY, mul(0.22, rollDiameter));
  const supportBack = sub(rollCenterZ, mul(0.35, rollDiameter));
  const supportFront = add(rollCenterZ, mul(0.35, rollDiameter));
  const supportTopBack = sub(rollCenterZ, mul(0.18, rollDiameter));
  const supportTopFront = add(rollCenterZ, mul(0.18, rollDiameter));
  const handleBackZ = mul(-0.45, length);
  const handleFrontZ = mul(0.39, length);
  const handleAxisY = sub(height, halfBar);
  const tapeDepth = sub(halfLength, rollCenterZ);
  const tapeCenterZ = add(rollCenterZ, mul(0.5, tapeDepth));
  const noseTop = rollTop;
  const noseHeight = sub(noseTop, baseThickness);
  const noseCenterY = add(baseThickness, mul(0.5, noseHeight));
  const noseBackZ = sub(halfLength, mul(0.22, length));
  const noseWidth = mul(0.86, width);
  const halfCutterWidth = mul(0.5, cutterWidth);
  const cutterNotch = mul(0.65, cutterDepth);
  const cutterTooth = mul(0.375, cutterWidth);
  const cutterGap = mul(0.25, cutterWidth);
  const cutterHalfGap = mul(0.125, cutterWidth);
  const axleRadius = mul(0.08, coreDiameter);

  const supportSection = (x: Value): readonly Point[] => [
    { x, y: baseThickness, z: supportBack },
    { x, y: supportHeight, z: supportTopBack },
    { x, y: supportHeight, z: supportTopFront },
    { x, y: baseThickness, z: supportFront },
  ];

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "packingTapeDispenser",
    name: "packing tape dispenser",
    draw: {
      family: "packingTools",
      units: PACKING_TOOLS_UNITS,
      seed,
      fixed: params,
      bands: PACKING_TOOLS_BANDS.packingTapeDispenser,
      limits: {
        length: positive("m", "The dispenser base has positive length along +Z."),
        width: positive("m", "The dispenser has positive width."),
        height: positive("m", "The handle rises to a positive height."),
        baseThickness: positive("m", "The base slab has positive thickness."),
        baseGap: positive("m", "The roll clears the base by a positive gap."),
        rollDiameter: positive("m", "The tape roll has positive diameter."),
        rollWidth: within("width", "The tape roll fits across the dispenser."),
        coreDiameter: within("rollDiameter", "The hollow core is inside the roll."),
        handleDiameter: positive("m", "The handle bar has positive diameter."),
        handClearance: positive("m", "The fingers' room under the handle is positive."),
        tapeThickness: positive("m", "The tape lead has positive thickness."),
        cutterWidth: within("width", "The cutter blade fits across the dispenser."),
        cutterDepth: positive("m", "The cutter teeth have positive depth."),
        cutterThickness: positive("m", "The cutter blade has positive thickness."),
        mass: positive("kg", "The complete tape dispenser has positive mass."),
      },
      constraints: [
        {
          terms: {
            height: 1,
            handleDiameter: -0.5,
            baseThickness: -1,
            baseGap: -1,
            rollDiameter: -1,
            tapeThickness: -1,
            handClearance: -1,
          },
          minimum: 0,
          reason: "The handle leaves the declared fingers' room above the tape.",
        },
        {
          terms: { rollWidth: 1, width: -0.88 },
          maximum: 0,
          reason: "The tape roll fits between the two cheeks.",
        },
        {
          terms: { length: -0.4, rollDiameter: 0.5, handleDiameter: 0.5 },
          maximum: 0,
          reason: "The rear handle post stands behind the roll.",
        },
        {
          terms: { length: 0.33, rollDiameter: -0.5, handleDiameter: -0.5 },
          minimum: 0,
          reason: "The nose and its front post stand ahead of the roll.",
        },
      ],
    },
    parts: [
      {
        id: "base",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ(width, length, 0),
            chamferedXZ(mul(0.97, width), mul(0.97, length), baseThickness),
          ],
        },
        color: "#484d55",
      },
      {
        id: "support-left",
        shape: {
          type: "loft",
          outer: [
            supportSection(mul(-1, halfWidth)),
            supportSection(mul(-1, innerCheek)),
          ],
        },
        color: "#5c626b",
      },
      {
        id: "support-right",
        shape: {
          type: "loft",
          outer: [
            supportSection(innerCheek),
            supportSection(halfWidth),
          ],
        },
        color: "#5c626b",
      },
      {
        id: "axle",
        shape: {
          type: "strut",
          radius: axleRadius,
          from: {
            part: null,
            offset: { x: mul(-1, halfWidth), y: rollCenterY, z: rollCenterZ },
          },
          to: {
            part: null,
            offset: { x: halfWidth, y: rollCenterY, z: rollCenterZ },
          },
        },
        color: "#8d949c",
      },
      {
        id: "roll",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: halfRoll, inner: halfCore },
            { y: rollWidth, outer: halfRoll, inner: halfCore },
          ],
        },
        color: "#d9c27a",
      },
      {
        id: "hub",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: halfCore, inner: axleRadius },
            { y: rollWidth, outer: halfCore, inner: axleRadius },
          ],
        },
        color: "#8a7d58",
      },
      {
        id: "tapeLead",
        shape: {
          type: "loft",
          outer: [
            rectangleXZ(rollWidth, tapeDepth, rollTop, tapeCenterZ),
            rectangleXZ(
              rollWidth,
              tapeDepth,
              add(rollTop, tapeThickness),
              tapeCenterZ,
            ),
          ],
        },
        color: "#eadfae",
      },
      {
        id: "nose",
        shape: {
          type: "loft",
          outer: [
            chamferedXY(noseWidth, noseHeight, noseCenterY, noseBackZ),
            chamferedXY(noseWidth, noseHeight, noseCenterY, halfLength),
          ],
        },
        color: "#4f555d",
      },
      {
        id: "cutter",
        shape: {
          type: "extrusion",
          outer: [
            { x: mul(-1, halfCutterWidth), y: 0 },
            { x: halfCutterWidth, y: 0 },
            { x: halfCutterWidth, y: cutterNotch },
            { x: cutterTooth, y: cutterDepth },
            { x: cutterGap, y: cutterNotch },
            { x: cutterHalfGap, y: cutterDepth },
            { x: 0, y: cutterNotch },
            { x: mul(-1, cutterHalfGap), y: cutterDepth },
            { x: mul(-1, cutterGap), y: cutterNotch },
            { x: mul(-1, cutterTooth), y: cutterDepth },
            { x: mul(-1, halfCutterWidth), y: cutterNotch },
          ],
          depth: cutterThickness,
        },
        color: "#aeb4bb",
      },
      {
        id: "handlePostBack",
        shape: {
          type: "strut",
          radius: halfBar,
          from: { part: null, offset: { y: baseThickness, z: handleBackZ } },
          to: { part: null, offset: { y: handleAxisY, z: handleBackZ } },
        },
        color: "#3d4249",
      },
      {
        id: "handlePostFront",
        shape: {
          type: "strut",
          radius: halfBar,
          from: { part: null, offset: { y: noseTop, z: handleFrontZ } },
          to: { part: null, offset: { y: handleAxisY, z: handleFrontZ } },
        },
        color: "#3d4249",
      },
      {
        id: "handleBar",
        shape: {
          type: "strut",
          radius: halfBar,
          from: { part: null, offset: { y: handleAxisY, z: handleBackZ } },
          to: { part: null, offset: { y: handleAxisY, z: handleFrontZ } },
        },
        color: "#3d4249",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            x: mul(-1, halfRollWidth),
            y: rollCenterY,
            z: rollCenterZ,
          },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        child: { part: "roll", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: {
            x: mul(-1, halfRollWidth),
            y: rollCenterY,
            z: rollCenterZ,
          },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        child: { part: "hub", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: {
            x: 0,
            y: add(add(rollTop, tapeThickness), mul(0.5, cutterThickness)),
            z: sub(halfLength, cutterDepth),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "cutter", align: { x: "center", y: "min", z: "center" } },
      },
    ],
    joints: [
      {
        id: "roller",
        kind: "crank",
        at: {
          part: null,
          offset: { y: rollCenterY, z: rollCenterZ },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["roll", "hub"],
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handleBar",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: sub(sub(handleFrontZ, handleBackZ), handleDiameter),
      },
      {
        id: "cutterEdge",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "cutter",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: cutterWidth,
      },
      {
        id: "tapeLead",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "tapeLead",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: rollWidth,
        depth: tapeDepth,
      },
    ],
    stands: true,
    physics: {
      mass,
      material: "plastic",
      rests: "rubber",
    },
  };
}
