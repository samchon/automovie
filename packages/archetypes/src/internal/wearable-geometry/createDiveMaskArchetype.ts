import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { DIVE_MASK_COLORS } from "./DIVE_MASK_COLORS";
import { DIVE_MASK_REFERENCE } from "./DIVE_MASK_REFERENCE";
import { DIVE_MASK_UNITS } from "./DIVE_MASK_UNITS";

/**
 * A diving mask over the eyes and nose, its lens on the origin: a hollow skirt
 * behind the lens and a strap from one side of it round the head to the other.
 *
 * The author sets the strap's reach to the head. With its `matter` it is limp between the
 * skirt's two sides. Without, it is stiff.
 */
export function createDiveMaskArchetype(
  params: AutoMovieArchetypeDiveMask.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiveMask.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const lensDepth = quantity<Dimension>("lensDepth");
  const skirtDepth = quantity<Dimension>("skirtDepth");
  const skirt = quantity<Dimension>("skirtThickness");
  const reach = quantity<Dimension>("strapReach");
  const strap = quantity<Dimension>("strapThickness");
  const { location, id, matter, colors: chosen, ...stated } = params;
  const colors = { ...DIVE_MASK_COLORS, ...chosen };
  const half = scaled(0.5, width);
  // The middle of the strap runs half its thickness outside of what it goes round.
  const beside = sum(half, scaled(0.5, strap));
  return {
    type: "model",
    location,
    id: id ?? "diveMask",
    name: "a diving mask",
    draw: {
      family: "diveMask",
      units: DIVE_MASK_UNITS,
      seed,
      fixed: { ...DIVE_MASK_REFERENCE, ...stated },
      limits: {
        width: authoredLimit("m", "Supply dive mask lens width in metres."),
        height: authoredLimit("m", "Supply dive mask lens height in metres."),
        mass: authoredLimit("kg", "Supply dive mask mass in kilograms."),
        lensDepth: authoredLimit("m", "The lens and its frame have a depth."),
        skirtDepth: authoredLimit("m", "The skirt stands off the lens round the face."),
        skirtThickness: authoredLimit("m", "The skirt has a thickness."),
        strapReach: authoredLimit("m", "The strap goes behind a head."),
        strapHeight: authoredLimit("m", "The strap has a height."),
        strapThickness: authoredLimit("m", "The strap has a thickness."),
        seatDepth: {
          ...authoredLimit<Dimension>("m", "The face seats inside the skirt."),
          maximum: "skirtDepth",
        },
        noseReach: authoredLimit("m", "The nose stands before the face."),
      },
      constraints: [
        {
          terms: { height: 1, strapHeight: -1 },
          minimum: 0,
          reason: "The strap meets the skirt's sides.",
        },
        {
          terms: { height: 0.5, skirtThickness: -1 },
          minimum: 0,
          reason: "The skirt is open to the face.",
        },
        {
          terms: { width: 0.5, skirtThickness: -1 },
          minimum: 0,
          reason: "The skirt is open to the face from side to side.",
        },
      ],
    },
    parts: [
      {
        id: "lens",
        shape: { type: "box", width, height, depth: lensDepth },
        color: colors.lens,
      },
      ...(["top", "bottom"] as const).map((name) => ({
        id: `skirt-${name}`,
        shape: { type: "box" as const, width, height: skirt, depth: skirtDepth },
        color: colors.skirt,
      })),
      ...(["left", "right"] as const).map((name) => ({
        id: `skirt-${name}`,
        shape: {
          type: "box" as const,
          width: skirt,
          height: difference(height, scaled(2, skirt)),
          depth: skirtDepth,
        },
        color: colors.skirt,
      })),
      {
        id: "strap",
        shape: {
          type: "path",
          section: {
            width: quantity<Dimension>("strapHeight"),
            thickness: strap,
            across: { x: 0, y: 0, z: 1 },
          },
          // Half an ellipse round the head, from one side past the back to the other.
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: beside, y: sum(reach, scaled(0.5, strap)) },
              from: 0,
              to: 180,
              segments: 24,
            },
          ],
        },
        color: colors.strap,
        ...cordOf(matter, ["leftStrapMount", "rightStrapMount"]),
      },
    ],
    // The strap draws in round the skirt's sides.
    fits: [{ parts: ["skirt-left", "skirt-right", "strap"], depth: scaled(0.5, strap) }],
    connections: [
      ...(
        [
          ["top", { y: "max" }],
          ["bottom", { y: "min" }],
          ["left", { x: "max" }],
          ["right", { x: "min" }],
        ] as const
      ).map(([name, edge]) => ({
        parent: { part: "lens", align: { ...edge, z: "min" as const } },
        child: { part: `skirt-${name}`, align: { ...edge, z: "max" as const } },
      })),
      {
        // Its ends lie on the skirt's sides, midway along them.
        parent: {
          part: "lens",
          align: { z: "min" },
          offset: { z: scaled(-0.5, skirtDepth) },
          turn: { x: -90 },
        },
        child: { part: "strap" },
      },
    ],
    sites: touching([
      ...([
        ["leftStrapMount", 1],
        ["rightStrapMount", -1],
      ] as const).map(([id, side]) => ({
        id,
        at: {
          part: "lens",
          align: { z: "min" as const },
          offset: { x: scaled(side, beside), z: scaled(-0.5, skirtDepth) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      })),
      {
        id: "wear",
        at: {
          part: "lens",
          align: { z: "min" },
          offset: { z: scaled(-1, quantity<Dimension>("seatDepth")) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "nose",
        at: {
          part: "lens",
          align: { y: "min" },
          offset: { z: quantity<Dimension>("noseReach") },
        },
      },
    ]),
    rig: {
      symmetries: sidesAlike([["leftStrapMount", "rightStrapMount"]]),
    },
    physics: { mass: { dimension: "mass" }, material: "rubber" },
  };
}
type Dimension = AutoMovieArchetypeDiveMask.Dimension;

