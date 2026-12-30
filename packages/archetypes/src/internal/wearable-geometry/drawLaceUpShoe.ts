import type { IAutoMovieCountedGroup, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { difference } from "../authored-measures/difference";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { LACE_UP_SHOE_REFERENCE } from "./LACE_UP_SHOE_REFERENCE";
import { LACE_UP_SHOE_UNITS } from "./LACE_UP_SHOE_UNITS";
import { TOE_CHORDS } from "./TOE_CHORDS";

/**
 * The draw of a lace-up shoe: its footprint and mass are the author's, its
 * heights an estimated reference, and its places along and across the sole
 * estimated shares of the footprint, each replaced by a stated size.
 *
 * @param stated The author's sizes.
 * @param rows How many pairs of eyelets it has.
 * @param seed The draw's seed.
 */
export function drawLaceUpShoe(
  stated: Readonly<Partial<Record<Dimension, number>>>,
  rows: IAutoMovieCountedGroup.ICount,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const along = (share: number) => scaled<Dimension>(
    share,
    quantity<Dimension>("length"),
  );
  const across = (share: number) => scaled<Dimension>(
    share,
    quantity<Dimension>("width"),
  );
  return withReference<Dimension>(
    {
      family: "laceUpShoe",
      units: LACE_UP_SHOE_UNITS,
      seed,
      fixed: stated,
      laws: {
        ...TOE_CHORDS,
        heelWidth: across(0.9),
        heelDepth: along(0.16),
        ball: along(0.2),
        vamp: along(0.1),
        railWidth: across(0.1),
        railReach: across(0.42),
        railEnds: along(0.1),
        tipWidth: across(0.1),
        tabWidth: scaled<Dimension>(3, quantity<Dimension>("eyeletWire")),
        tongueWidth: across(0.31),
        tongueLength: along(0.27),
        eyeletReach: across(0.217),
        eyeletBack: along(0.083),
        eyeletPitch: along(0.057),
      },
      limits: {
        ...authoredLimits<Dimension>(LACE_UP_SHOE_UNITS, {
          length: "Supply shoe sole footprint length in metres.",
          width: "Supply shoe sole footprint width in metres.",
          mass: "Supply the weighed shoe in kilograms.",
        }),
        ...authoredLimits<Dimension>(LACE_UP_SHOE_UNITS, {
          heelWidth: "The heel has a width.",
          heelDepth: "The heel is round.",
          ball: "The ball lies ahead of the middle.",
          vamp: "The vamp begins ahead of the middle.",
          railWidth: "The rail has a width.",
          railReach: "The rails lie on either side.",
          railEnds: "A rail is longer than its row of eyelets.",
          tipWidth: "The upper closes at the toe.",
          tabWidth: "A tab holds each eyelet.",
          tongueWidth: "The tongue has a width.",
          tongueLength: "The tongue has a length.",
          eyeletReach: "The eyelets lie on either side.",
          eyeletBack: "The rear eyelets lie behind the middle.",
          eyeletPitch: "The eyelets stand in a row.",
        }),
      },
      constraints: [
        {
          terms: { heelWidth: 0.5, wall: -1 },
          minimum: 0,
          reason: "A heel fits between the walls.",
        },
        {
          terms: { length: 0.5, ball: -1 },
          minimum: 0,
          reason: "The toe rounds ahead of the ball.",
        },
        {
          terms: { ball: 1, vamp: -1 },
          minimum: 0,
          reason: "The vamp begins behind the ball.",
        },
        {
          terms: { length: 0.5, vamp: 1, heelDepth: -1 },
          minimum: 0,
          reason: "The sides run from the heel to the vamp.",
        },
        {
          terms: { length: 0.5, vamp: 1, tongueLength: -1 },
          minimum: 0,
          reason: "The foot goes in behind the tongue.",
        },
        {
          terms: { toeHeight: 1, soleThickness: -1, wall: -1 },
          minimum: 0,
          reason: "The toes fit under the upper.",
        },
        {
          terms: { instepHeight: 1, soleThickness: -1, wall: -1 },
          minimum: 0,
          reason: "The instep fits under the upper.",
        },
        {
          terms: {
            tipChord: 1,
            wall: -1,
          },
          minimum: 0,
          reason: "The toes fit between the walls.",
        },
        {
          terms: { collarHeight: 1, soleThickness: -1 },
          minimum: 0,
          reason: "The sides stand on the sole.",
        },
        {
          requires: [rows],
          terms: { ball: 1, eyeletBack: 1, eyeletPitch: difference<never>(1, rows.value) },
          minimum: 0,
          reason: "The eyelets end behind the ball.",
        },
        {
          requires: [rows],
          terms: { eyeletPitch: 1, eyeletBore: -2, eyeletWire: -4 },
          minimum: 0,
          reason: "The eyelets stand apart in their row.",
        },
      ],
    },
    LACE_UP_SHOE_REFERENCE,
  );
}

type Dimension = AutoMovieArchetypeLaceUpShoe.Dimension;
