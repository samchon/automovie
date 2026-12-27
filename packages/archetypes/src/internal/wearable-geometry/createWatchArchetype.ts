import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { declareWatchCrown } from "../watch-style/declareWatchCrown";
import { declareWatchHands } from "../watch-style/declareWatchHands";
import { declareWatchStrap } from "../watch-style/declareWatchStrap";
import { WATCH_COLORS } from "./WATCH_COLORS";
import { drawWearable } from "./drawWearable";

/**
 * A wristwatch resting dial up, its strap flat or closed round a wrist, with
 * hands on the dial when a minute hand's length is stated.
 */
export function createWatchArchetype(
  { sheet, colors: chosen, ...params }: AutoMovieArchetypeWatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWatch.Affordance,
  AutoMovieArchetypeWatch.Dimension
> {
  const colors = { ...WATCH_COLORS, ...chosen };
  const width = quantity("width");
  const caseLength = quantity("caseLength");
  const strap = declareWatchStrap(
    params.wristDiameter !== undefined,
    sheet,
    colors,
  );
  const crown =
    params.crownDiameter === undefined
      ? null
      : declareWatchCrown(params.crownSide === "left", colors.crown);
  const hands =
    params.minuteLength === undefined
      ? { parts: [], connections: [], joints: [], couplings: [] }
      : declareWatchHands(colors.hands);
  const joints = [...(crown === null ? [] : [crown.joint]), ...hands.joints];
  return {
    type: "model",
    id: params.id ?? "wearable",
    location: params.location,
    name: "watch",
    draw: drawWearable("watch", params, seed),
    parts: [
      ...strap.parts,
      {
        id: "case",
        shape: {
          type: "box",
          width,
          height: quantity("height"),
          depth: caseLength,
        },
        color: colors.case,
        // Polished metal round a glass. Estimated.
        roughness: 0.2,
      },
      ...(crown === null ? [] : [crown.part]),
      ...hands.parts,
    ],
    connections: [...strap.connections, ...hands.connections],
    fits: strap.fits,
    ...(joints.length === 0 ? {} : { joints, rig: { couplings: hands.couplings } }),
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "case",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
      },
      {
        id: "face",
        at: { part: "case", align: { y: "max" } },
        width,
        depth: caseLength,
      },
      {
        id: "bezel",
        at: {
          part: "case",
          align: { y: "max", z: "min" },
          offset: { z: scaled(0.5, quantity("bezelDepth")) },
        },
        width,
        depth: quantity("bezelDepth"),
      },
      {
        id: "wear",
        at: {
          ...strap.wear,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      strap.clasp,
      ...(crown === null ? [] : [crown.site]),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
