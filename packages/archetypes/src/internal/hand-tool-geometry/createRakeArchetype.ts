import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { combOutline } from "../device-parts/combOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { sectionBar } from "../device-parts/sectionBar";
import { RAKE_COLORS } from "./RAKE_COLORS";
import { RAKE_FORMS } from "./RAKE_FORMS";
import { RAKE_UNITS } from "./RAKE_UNITS";

type Dimension = AutoMovieArchetypeRake.Dimension;

/** Estimated sizes of a tool whose author states none, metres. */
const REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeRake.Kind,
    Readonly<Partial<Record<Dimension, number>>>
  >
> = {
  rake: { headSize: 0.03, reach: 0.08, thickness: 0.01, handleDiameter: 0.028 },
  hoe: {
    headSize: 0.03,
    reach: 0.08,
    thickness: 0.003,
    bladeHeight: 0.1,
    handleDiameter: 0.028,
  },
};

/**
 * A crosswise head on a long handle, its tines or its blade toward `+Z`. A head
 * of tines lies level on them. A blade falls from the head to its edge on the
 * ground, so its head stands higher.
 */
export function createRakeArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeRake.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRake.Affordance, Dimension> {
  const colors = { ...RAKE_COLORS, ...chosen };
  const form = params.form ?? RAKE_FORMS[params.kind];
  const bladed: boolean = form.head === "blade";
  const own: readonly Dimension[] = [
    "length",
    "width",
    "headSize",
    "reach",
    "thickness",
    "handleDiameter",
    "mass",
    ...(bladed ? (["bladeHeight"] as const) : []),
  ];
  const width = quantity<Dimension>("width");
  const headSize = quantity<Dimension>("headSize");
  const reach = quantity<Dimension>("reach");
  const thickness = quantity<Dimension>("thickness");
  const bladeHeight = quantity<Dimension>("bladeHeight");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const front = scaled<Dimension>(0.5, headSize);
  const root = scaled<Dimension>(ROOT, headSize);
  const sheet = scaled<Dimension>(0.5, thickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind ?? "ground-tool",
    name: form.name,
    draw: withReference<Dimension>(
      {
        family: "rake",
        units: RAKE_UNITS,
        seed,
        fixed: params,
        limits: {
          ...(params.form === undefined
            ? {}
            : authoredLimits<Dimension>(
                RAKE_UNITS,
                Object.fromEntries(
                  own.map((id) => [id, `${form.name} has a stated ${id}.`]),
                ),
              )),
          length: {
            ...authoredLimit<Dimension>(
              "m",
              "Supply overall tool length above the head in metres.",
            ),
            minimum: bladed ? "bladeHeight" : "headSize",
          },
          width: authoredLimit("m", "Supply head width in metres."),
          mass: authoredLimit("kg", "Supply complete tool mass in kilograms."),
        },
        // Each row orders sizes of one profile.
        constraints: bladed
          ? [
              {
                terms: { bladeHeight: 1, headSize: -1 },
                minimum: 0,
                reason: "The blade reaches below its head.",
              },
            ]
          : [
              {
                terms: { headSize: 1, thickness: -1 },
                minimum: 0,
                reason: "The tines are set in the head bar.",
              },
            ],
        choices: { parts: foreignSizes<Dimension>(RAKE_UNITS, own) },
      },
      params.form === undefined ? REFERENCE[params.kind] : {},
    ),
    parts: [
      {
        id: "head",
        shape: { type: "box", width, height: headSize, depth: headSize },
        color: colors.head,
        density: MATERIAL_DENSITIES.steel,
      },
      {
        ...(bladed
          ? sectionBar<Dimension>(
              "tines",
              [
                { y: 0, width, depth: thickness, z: difference(reach, sheet) },
                { y: bladeHeight, width, depth: thickness, z: sheet },
              ],
              colors.head,
            )
          : extrudedPart<Dimension>(
              "tines",
              combOutline(params.tines ?? TINES, params.tineGap ?? GAP, width, root, sum(root, reach)),
              thickness,
              colors.head,
            )),
        density: MATERIAL_DENSITIES.steel,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: scaled(0.5, handleDiameter),
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: quantity("length") } },
        },
        color: colors.handle,
        density: MATERIAL_DENSITIES.ash,
      },
    ],
    // A comb's tines are set in the head bar.
    fits: bladed ? [] : [{ parts: ["head", "tines"], depth: sheet }],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: bladed ? difference(bladeHeight, headSize) : 0 },
        },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: bladed
          ? { part: null, offset: { z: front } }
          : {
              part: null,
              offset: { y: sheet, z: difference(front, root) },
              // The comb's outline runs along its teeth, laid level toward `+Z`.
              turn: { x: 90 },
            },
        child: { part: "tines" },
      },
    ],
    sites: touching([
      {
        id: "face",
        at: {
          part: null,
          offset: { y: bladed ? 0 : sheet, z: sum(front, reach) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width,
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: handleDiameter,
        // The hands' bar is the handle above the head.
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
/** A head's tines when its author states none, and a gap in widths of one. */
const TINES: number = 14;

const GAP: number = 3;

/** How deep the tines' common root sits in the head bar, a share of the bar, which hides it. */
const ROOT: number = 0.25;
