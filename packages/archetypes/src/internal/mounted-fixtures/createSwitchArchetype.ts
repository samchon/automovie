import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { SWITCH_BANDS } from "./SWITCH_BANDS";
import { SWITCH_UNITS } from "./SWITCH_UNITS";
import { declarePushButton } from "./declarePushButton";
import { declareRockerSwitch } from "./declareRockerSwitch";

type Dimension = AutoMovieArchetypeSwitch.Dimension;

const ACROSS = authoredLimit<Dimension>("m", "The button has a diameter.");

const BUILD = {
  faceDepth: authoredLimit<Dimension>("m", "The face stands off its plate."),
  plateDepth: authoredLimit<Dimension>("m", "The plate stands off the wall."),
  margin: authoredLimit<Dimension>("m", "The plate frames the face."),
  mass: authoredLimit<Dimension>("kg", "The control has a weight."),
} as const;

/** Declare a rocker light switch or a round call button. */
export function createSwitchArchetype(
  params: AutoMovieArchetypeSwitch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwitch.Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const choices = {
    kind: {
      value: kind,
      options: {
        rocker: {
          bands: SWITCH_BANDS.rocker,
          limits: {
            ...BUILD,
            size: authoredLimit<Dimension>(
              "m",
              "The rocker's face has a height.",
            ),
            width: authoredLimit<Dimension>(
              "m",
              "The rocker's face has a width.",
            ),
            tilt: authoredLimit<Dimension>("degrees", "The rocker tilts."),
          },
        },
        button: {
          bands: SWITCH_BANDS.button,
          limits: {
            ...BUILD,
            size: ACROSS,
            width: ACROSS,
            travel: authoredLimit<Dimension>("m", "The button goes in."),
          },
        },
      },
    },
  };
  const draw = { family: "switch", units: SWITCH_UNITS, seed, fixed, choices };
  return kind === "rocker"
    ? declareRockerSwitch(
        location,
        id,
        takeStatedSizes<Dimension>({
          ...draw,
          laws: {
            tiltLean: difference<Dimension>(90, quantity<Dimension>("tilt")),
            tiltDip: {
              type: "projection",
              length: "size",
              angle: "tiltLean",
            },
          },
          constraints: [
            {
              terms: { plateDepth: 1, tiltDip: -0.5 },
              minimum: 0,
              reason: "A pressed end stays off the wall.",
            },
          ],
        }),
      )
    : declarePushButton(
        location,
        id,
        takeStatedSizes<Dimension>({
          ...draw,
          constraints: [
            {
              terms: { plateDepth: 1, travel: -1 },
              minimum: 0,
              reason: "A pressed button stays off the wall.",
            },
            {
              terms: { faceDepth: 1, travel: -1 },
              minimum: 0,
              reason: "A pressed button stays proud of its plate.",
            },
            {
              terms: { size: 1, width: -1 },
              minimum: 0,
              maximum: 0,
              reason: "A round button is as wide as it is high.",
            },
          ],
        }),
      );
}
