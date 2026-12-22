import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { GARMENT_STORAGE_UNITS } from "./GARMENT_STORAGE_UNITS";

type Dimension = AutoMovieArchetypeGarmentStorage.Dimension;

const HANGER_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the shoulder span of a clothes hanger; no product was measured.",
  },
  height: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the overall height of a clothes hanger; no product was measured.",
  },
  thickness: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "height",
    open: "minimum",
    source: "Authored: the depth of the hanger frame along Z.",
  },
  stock: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "width",
    open: "minimum",
    source: "Authored: the section size of the hanger arms and trouser bar.",
  },
  hookWire: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "hookRadius",
    open: "minimum",
    source: "Authored: the diameter of the bent hook wire, thinner than its curl.",
  },
  hookRadius: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "height",
    open: "minimum",
    source: "Authored: the radius of the hook curl, inside the hanger height.",
  },
  mass: {
    required: true,
    unit: "kg",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the empty mass of a clothes hanger; no product was measured.",
  },
};

const RACK_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the outer width of a garment rack between its posts.",
  },
  height: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the overall height of a garment rack to the rail top.",
  },
  depth: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the length of the floor feet along Z.",
  },
  postDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "width",
    open: "minimum",
    source: "Authored: the diameter of the two upright posts.",
  },
  railDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "height",
    open: "minimum",
    source: "Authored: the diameter of the hanging rail along X.",
  },
  lowerRailHeight: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "height",
    open: "both",
    source: "Authored: the height of the lower cross rail above the floor.",
  },
  mass: {
    required: true,
    unit: "kg",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Authored: the empty mass of a garment rack; no product was measured.",
  },
};

/** The dimensions of the garment storage family. */
export function drawGarmentStorage(
  kind: AutoMovieArchetypeGarmentStorage.Kind,
  params: AutoMovieArchetypeGarmentStorage.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "garmentStorage",
    units: GARMENT_STORAGE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: params.kind === "clothesHanger"
      ? {
          width: params.width,
          height: params.height,
          thickness: params.thickness,
          stock: params.stock,
          hookWire: params.hookWire,
          hookRadius: params.hookRadius,
          mass: params.mass,
        }
      : {
          width: params.width,
          height: params.height,
          depth: params.depth,
          postDiameter: params.postDiameter,
          railDiameter: params.railDiameter,
          lowerRailHeight: params.lowerRailHeight,
          mass: params.mass,
        },
    constraints: params.kind === "clothesHanger"
      ? [
          {
            terms: { height: 1, hookRadius: -2, hookWire: -1 },
            minimum: 0,
            reason: "The hook curl fits inside the height above the shoulders.",
          },
          {
            terms: { width: 1, stock: -1 },
            minimum: 0,
            reason: "The hanger arms fit inside the shoulder span.",
          },
        ]
      : [
          {
            terms: { width: 1, postDiameter: -2 },
            minimum: 0,
            reason: "The rail keeps a positive free run between both posts.",
          },
          {
            terms: { height: 1, railDiameter: -1, postDiameter: -1 },
            minimum: 0,
            reason: "The posts keep a positive free run from the feet to the rail.",
          },
          {
            terms: { depth: 1, postDiameter: -1 },
            minimum: 0,
            reason: "The floor feet extend beyond the post diameter.",
          },
          {
            terms: { lowerRailHeight: 1, postDiameter: -1, railDiameter: -0.5 },
            minimum: 0,
            reason: "The lower rail stands clear above the feet.",
          },
          {
            terms: { height: 1, lowerRailHeight: -1, railDiameter: -1.5 },
            minimum: 0,
            reason: "The lower rail stays below the upper rail.",
          },
        ],
    choices: {
      kind: {
        value: kind,
        options: {
          clothesHanger: { limits: HANGER_LIMITS },
          garmentRack: { limits: RACK_LIMITS },
        },
      },
    },
  };
}
