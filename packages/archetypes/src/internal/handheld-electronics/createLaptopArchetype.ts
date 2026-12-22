import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";
import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";

/** Depth of the five key rows, metres. */
const KEY_FIELD = 5 * KEYBOARD_HARDWARE_PITCH;

/** Share of the base thickness a power button travels; authored, not measured. */
const POWER_BUTTON_TRAVEL = 0.2;

/** Dimensions that author the palm rest strip and its trackpad, metres. */
type PalmRestDimension = "palmRestDepth" | "trackpadWidth" | "trackpadDepth";

/** The laptop draw with the palm rest strip's authored dimensions. */
type PalmRestDrawDimension =
  | AutoMovieArchetypeLaptop.Dimension
  | PalmRestDimension;

/**
 * A laptop standing open, whose lid turns on the deck's rear edge until it lies
 * on the keys. A palm rest strip in front of the keys carries the trackpad and
 * the left palm rest.
 */
export function createLaptopArchetype(
  params: AutoMovieArchetypeLaptop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLaptop.Affordance,
  AutoMovieArchetypeLaptop.Dimension
> {
  const baseDraw = drawKeyboardHardware("laptop", params, seed);
  const palmRest = params.palmRest;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeLaptop.Dimension> =
    palmRest === undefined
      ? baseDraw
      : withPalmRestDraw(baseDraw, palmRest);
  const header = {
    type: "model",
    id: params.id ?? "keyboard",
    location: params.location,
    draw,
  } as const;
  const laptop = declareLaptop(header, palmRest?.depth ?? 0);
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const margin = { dimension: "margin" } as const;
  const lidThickness = { dimension: "lidThickness" } as const;
  return {
    ...laptop,
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "base",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: { dimension: "opening" },
        carries: ["lid"],
      },
      {
        id: "powerButton",
        kind: "button",
        at: {
          part: "base",
          align: { x: "max", y: "max", z: "min" },
          offset: { x: { operator: "*", left: -0.5, right: margin }, z: margin },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: { operator: "*", left: POWER_BUTTON_TRAVEL, right: height },
        carries: [],
        rides: null,
      },
    ],
    sites: [
      ...(laptop.sites ?? []),
      {
        id: "lidGrip",
        kind: "handle",
        symmetry: "none",
        rides: "hinge",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: lidThickness,
        length: { operator: "/", left: width, right: 3 },
      },
      ...(palmRest === undefined ? [] : declarePalmRestSites(palmRest)),
    ],
  };
}

/** The draws with the palm rest strip's own dimensions and fit constraints. */
function withPalmRestDraw(
  base: IAutoMovieModelDraw<AutoMovieArchetypeLaptop.Dimension>,
  palmRest: AutoMovieArchetypeLaptop.IPalmRest,
): IAutoMovieModelDraw<AutoMovieArchetypeLaptop.Dimension> {
  const units: Readonly<Record<PalmRestDrawDimension, AutoMovieModelUnit>> = {
    ...base.units,
    palmRestDepth: "m",
    trackpadWidth: "m",
    trackpadDepth: "m",
  };
  const fixed: Readonly<Partial<Record<PalmRestDrawDimension, number | undefined>>> = {
    ...base.fixed,
    palmRestDepth: palmRest.depth,
    trackpadWidth: palmRest.trackpadWidth,
    trackpadDepth: palmRest.trackpadDepth,
  };
  const constraints: readonly IAutoMovieModelConstraint<PalmRestDrawDimension>[] = [
    ...(base.constraints ?? []),
    {
      terms: { depth: 1, margin: -2 },
      minimum: KEY_FIELD + palmRest.depth,
      reason: "The palm rest, the five key rows and the rear margin fit the deck's depth.",
    },
    {
      terms: { width: 1, margin: -2 },
      minimum: palmRest.trackpadWidth,
      reason: "The trackpad and the palm strips fit between the deck's side margins.",
    },
    {
      terms: { palmRestDepth: 1, trackpadDepth: -1 },
      minimum: 0,
      reason: "The trackpad's depth fits within the palm rest strip.",
    },
  ];
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeLaptop.Dimension> = {
    ...base,
    units,
    fixed,
    constraints,
  };
  return draw;
}

/** The left palm rest and the centred trackpad on the strip in front of the keys. */
function declarePalmRestSites(
  palmRest: AutoMovieArchetypeLaptop.IPalmRest,
): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<"palmRestSteady" | "trackpad">,
  AutoMovieArchetypeLaptop.Dimension
>[] {
  const width = { dimension: "width" } as const;
  const margin = { dimension: "margin" } as const;
  const stripCentre = {
    operator: "-",
    left: {
      operator: "*",
      left: -0.5,
      right: palmRest.depth,
    },
    right: margin,
  } as const;
  const palmWidth = {
    operator: "*",
    left: 0.5,
    right: {
      operator: "-",
      left: {
        operator: "-",
        left: width,
        right: { operator: "*", left: 2, right: margin },
      },
      right: palmRest.trackpadWidth,
    },
  } as const;
  const palmOffset = {
    operator: "+",
    left: { operator: "*", left: 0.5, right: margin },
    right: {
      operator: "*",
      left: 0.25,
      right: {
        operator: "-",
        left: width,
        right: palmRest.trackpadWidth,
      },
    },
  } as const;
  return [
    {
      id: "palmRestSteady",
      kind: "surface",
      at: {
        part: "base",
        align: { x: "min", y: "max", z: "max" },
        offset: { x: palmOffset, z: stripCentre },
      },
      width: palmWidth,
      depth: palmRest.depth,
    },
    {
      id: "trackpad",
      kind: "surface",
      at: {
        part: "base",
        align: { y: "max", z: "max" },
        offset: { z: stripCentre },
      },
      width: palmRest.trackpadWidth,
      depth: palmRest.trackpadDepth,
    },
  ];
}
