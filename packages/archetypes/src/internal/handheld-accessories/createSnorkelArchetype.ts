import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { roundPart } from "../device-parts/roundPart";
import { SNORKEL_UNITS } from "./SNORKEL_UNITS";

type Dimension = AutoMovieArchetypeSnorkel.Dimension;

/** An authored tube, its passage and the mouthpiece's reach, metres. */
const TUBE = { diameter: 0.022, bore: 0.019, reach: 0.05 } as const;

/**
 * The mouthpiece's direction from the mouth: out beside the cheek, back along it
 * and down, so that it enters the chamber under the barrel. Its length is one.
 */
const WAY = { x: 0.768, y: -0.28, z: -0.576 } as const;

/** The mouthpiece's widths in shares of the tube's. */
const NARROW: number = 0.5;

const RUBBER: string = "#1f2a36";

/**
 * A snorkel with a mouthpiece and a vertical tube beside the head. The
 * mouthpiece opens into a chamber under the tube, so the air passes from the
 * mouth to the open top.
 */
export function createSnorkelArchetype(
  params: AutoMovieArchetypeSnorkel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSnorkel.Affordance, Dimension> {
  const length = quantity<Dimension>("length");
  const outer = scaled<Dimension>(0.5, quantity("diameter"));
  const inner = scaled<Dimension>(0.5, quantity("bore"));
  const reach = quantity<Dimension>("reach");
  const foot = { x: scaled<Dimension>(WAY.x, reach), z: scaled<Dimension>(WAY.z, reach) };
  // The mouthpiece ends in the middle of the chamber's height.
  const floor = scaled<Dimension>(2 * WAY.y, reach);
  const wall = difference<Dimension>(outer, inner);
  const chamber = scaled<Dimension>(-2 * WAY.y, reach);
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
      roundPart<Dimension>("barrel", outer, length, "#f2c230", inner),
      {
        // Open toward the mouthpiece, which enters along the part's own +X.
        id: "chamber",
        shape: {
          type: "tube",
          segments: 18,
          arc: { from: 45, to: 315 },
          stations: [
            { y: 0, outer, inner },
            { y: chamber, outer, inner },
          ],
        },
        color: RUBBER,
      },
      roundPart<Dimension>("drain", outer, wall, RUBBER),
      roundPart<Dimension>(
        "mouthpiece",
        scaled(NARROW, outer),
        reach,
        RUBBER,
        scaled(NARROW, inner),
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
            along: { x: -WAY.x, y: 0, z: -WAY.z },
          },
        },
        child: { part: "chamber" },
      },
      {
        parent: { part: null, offset: { ...foot, y: floor } },
        child: { part: "drain", align: { y: "max" } },
      },
      {
        parent: { part: null, facing: { out: WAY } },
        child: { part: "mouthpiece" },
      },
    ],
    sites: touching([
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "top",
        kind: "socket",
        at: { part: "barrel", align: { y: "max" } },
      },
    ]),
    physics: { mass: quantity("mass"), material: "rubber" },
  };
}
