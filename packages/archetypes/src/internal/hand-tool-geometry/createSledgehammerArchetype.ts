import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import { SLEDGEHAMMER_COLORS } from "./SLEDGEHAMMER_COLORS";
import { SLEDGEHAMMER_FORMS } from "./SLEDGEHAMMER_FORMS";
import { SLEDGEHAMMER_HANDLE_DENSITY } from "./SLEDGEHAMMER_HANDLE_DENSITY";
import { SLEDGEHAMMER_HANDLE_RADIUS } from "./SLEDGEHAMMER_HANDLE_RADIUS";
import { SLEDGEHAMMER_UNITS } from "./SLEDGEHAMMER_UNITS";

type Dimension = AutoMovieArchetypeSledgehammer.Dimension;

/** Authored sizes of a named tool's head whose author states none, metres. */
const HEADS: Readonly<
  Record<
    AutoMovieArchetypeSledgehammer.Kind,
    Readonly<Partial<Record<Dimension, number>>>
  >
> = {
  sledgehammer: { headWidth: 0.08, headHeight: 0.08 },
  pickaxe: { head: 0.56, headWidth: 0.04, headHeight: 0.08 },
};

/** The sizes every such tool has. */
const SIZES: readonly Dimension[] = [
  "length",
  "head",
  "headWidth",
  "headHeight",
  "handleDiameter",
  "headMass",
  "mass",
];

/**
 * A two-handed striking tool standing on its head, the handle up `+Y` and the
 * striking end toward `+Z`.
 */
export function createSledgehammerArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeSledgehammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSledgehammer.Affordance,
  Dimension
> {
  const colors = { ...SLEDGEHAMMER_COLORS, ...chosen };
  const form = params.form ?? SLEDGEHAMMER_FORMS[params.kind];
  const pick: boolean = form.head === "pick";
  const height = quantity<Dimension>("headHeight");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind ?? "striking-tool",
    name: form.name,
    draw: withReference<Dimension>(
      {
        family: "sledgehammer",
        units: SLEDGEHAMMER_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(SLEDGEHAMMER_UNITS, {
            head: "The head's length along Z.",
            headWidth: "The head's width across the handle.",
            headHeight: "The head's height along the handle.",
            handleDiameter: "The hands close round the handle.",
            headMass: "The striking head's mass.",
            mass: "The whole tool's mass.",
            ...(pick
              ? {
                  droop: "The pick's arms fall away from its eye.",
                  eye: "The handle stands in the pick's eye.",
                  tipWidth: "The pick's point has a width.",
                  tipHeight: "The pick's ends have a height.",
                }
              : {}),
          }),
          length: {
            ...authoredLimit<Dimension>(
              "m",
              "The tool's overall length, its handle standing out of the head.",
            ),
            minimum: "headHeight",
          },
        },
        laws: pick
          ? {
              droop: scaled(0.42, height),
              eye: scaled(0.12, quantity("head")),
              tipWidth: scaled(0.25, quantity("headWidth")),
              tipHeight: scaled(0.1, height),
            }
          : {},
        constraints: pick
          ? [
              {
                terms: { head: 1, eye: -1 },
                minimum: 0,
                reason: "The pick's arms reach out of its eye.",
              },
            ]
          : [],
        choices: {
          parts: foreignSizes<Dimension>(SLEDGEHAMMER_UNITS, [
            ...SIZES,
            ...(pick ? (["droop", "eye", "tipWidth", "tipHeight"] as const) : []),
          ]),
        },
      },
      {
        handleDiameter: 2 * SLEDGEHAMMER_HANDLE_RADIUS,
        ...(params.form === undefined ? HEADS[params.kind] : {}),
      },
    ),
    parts: [
      {
        ...(pick
          ? pickHead(colors.head)
          : {
              id: "head",
              shape: {
                type: "box" as const,
                width: quantity<Dimension>("headWidth"),
                height,
                depth: quantity<Dimension>("head"),
              },
              color: colors.head,
            }),
        mass: quantity<Dimension>("headMass"),
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("handleDiameter")),
          // Up from the head's eye to the overall length.
          from: {
            part: "head",
            // A pick's head lies on its side in its own frame.
            align: pick ? ({ z: "min" } as const) : ({ y: "max" } as const),
          },
          to: { part: null, offset: { y: quantity("length") } },
        },
        color: colors.handle,
        leastDensity: SLEDGEHAMMER_HANDLE_DENSITY,
      },
    ],
    // A pick whose arms fall below its eye would stand on their ends.
    relations: [{ type: "above", things: ["head"] }],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, height) },
          turn: { x: pick ? 90 : 0 },
        },
        child: { part: "head" },
      },
    ],
    sites: touching([
      {
        id: "face",
        at: {
          part: null,
          offset: {
            y: pick
              ? difference(scaled(0.5, height), quantity("droop"))
              : scaled(0.5, height),
            z: scaled(0.5, quantity("head")),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: quantity(pick ? "tipWidth" : "headWidth"),
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: quantity("handleDiameter"),
        // The handle the hands hold, above the head.
        length: {
          between: [
            { part: "handle", align: { y: "min" } },
            { part: "handle", align: { y: "max" } },
          ],
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "steel" },
  };
}

/** Sections of a pick from its chisel to its point: which arm, and how far out on it. */
const ARMS = [
  [-1, 1], [-1, 0.7], [-1, 0.4], [-1, 0], [1, 0], [1, 0.4], [1, 0.7], [1, 1],
] as const;

/**
 * A pick's head, one arm to a point toward `+Z` and one to a chisel edge toward
 * `-Z`, both falling away from the ends of the level eye in one curve, so that
 * the head stands on its eye.
 */
function pickHead(color: string): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  Dimension
> {
  return sectionBar<Dimension>(
    "head",
    // Along local Y through the eye, local Z down, as the connection turns it.
    ARMS.map(([side, out]) => ({
      y: scaled(0.5 * side, toward("eye", "head", out)),
      width:
        side > 0
          ? toward("headWidth", "tipWidth", out)
          : quantity<Dimension>("headWidth"),
      depth: toward("headHeight", "tipHeight", out),
      z: scaled(out ** 2, quantity("droop")),
    })),
    color,
  );
}

/** A size on the way from the eye's to the end's, by how far out on the arm it is. */
function toward(
  from: Dimension,
  to: Dimension,
  out: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return sum(scaled(1 - out, quantity(from)), scaled(out, quantity(to)));
}
