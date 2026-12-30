import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { roundPart } from "../device-parts/roundPart";
import { SNORKEL_BUILD } from "./SNORKEL_BUILD";
import { SNORKEL_COLORS } from "./SNORKEL_COLORS";
import { SNORKEL_UNITS } from "./SNORKEL_UNITS";

type Dimension = AutoMovieArchetypeSnorkel.Dimension;

/** An estimated tube, its passage and the mouthpiece's reach, metres. */
const TUBE = { diameter: 0.022, bore: 0.019, reach: 0.05 } as const;

/**
 * A snorkel with a mouthpiece and a vertical tube beside the head. The
 * mouthpiece opens into a chamber under the tube, so the air passes from the
 * mouth to the open top.
 */
export function createSnorkelArchetype(
  params: AutoMovieArchetypeSnorkel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSnorkel.Affordance, Dimension> {
  const { way, mouthpiece } = { ...SNORKEL_BUILD, ...params.build };
  const colors = { ...SNORKEL_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const outer = scaled<Dimension>(0.5, quantity("diameter"));
  const inner = scaled<Dimension>(0.5, quantity("bore"));
  const reach = quantity<Dimension>("reach");
  const foot = {
    x: scaled<Dimension>(way.x, reach),
    z: scaled<Dimension>(way.z, reach),
  };
  // The mouthpiece ends in the middle of the chamber's height.
  const floor = scaled<Dimension>(scaled<never>(2, way.y), reach);
  const wall = difference<Dimension>(outer, inner);
  const chamber = scaled<Dimension>(scaled<never>(-2, way.y), reach);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "snorkel",
    name: "a snorkel",
    draw: {
      family: "snorkel",
      units: SNORKEL_UNITS,
      seed,
      fixed: { ...TUBE, ...params },
      limits: {
        length: authoredLimit("m", "Measured snorkel barrel rise"),
        diameter: {
          ...authoredLimit<Dimension>("m", "The mouthpiece reaches past the tube's side."),
          maximum: "reach",
        },
        bore: {
          ...authoredLimit<Dimension>("m", "The passage lies inside the tube's wall."),
          maximum: "diameter",
          open: "both",
        },
        reach: authoredLimit("m", "Measured reach of the mouthpiece"),
        mass: authoredLimit("kg", "Measured snorkel mass"),
      },
    },
    parts: [
      roundPart<Dimension>("barrel", outer, length, colors.barrel, inner),
      {
        // Open toward the mouthpiece, which enters along the part's own +X.
        id: "chamber",
        shape: {
          type: "tube",
          arc: { from: 45, to: 315 },
          stations: [
            { y: 0, outer, inner },
            { y: chamber, outer, inner },
          ],
        },
        color: colors.rubber,
      },
      roundPart<Dimension>("drain", outer, wall, colors.rubber),
      roundPart<Dimension>(
        "mouthpiece",
        scaled(mouthpiece, outer),
        reach,
        colors.rubber,
        scaled(mouthpiece, inner),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: foot },
        child: { part: "barrel", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { ...foot, y: floor },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: scaled<never>(-1, way.x), y: 0, z: scaled<never>(-1, way.z) },
          },
        },
        child: { part: "chamber" },
      },
      {
        parent: { part: null, offset: { ...foot, y: floor } },
        child: { part: "drain", align: { y: "max" } },
      },
      {
        parent: { part: null, facing: { out: way } },
        child: { part: "mouthpiece" },
      },
    ],
    sites: touching([
      {
        id: "wear",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "top",
        at: { part: "barrel", align: { y: "max" } },
      },
    ]),
    physics: { mass: quantity("mass"), material: "rubber" },
  };
}
