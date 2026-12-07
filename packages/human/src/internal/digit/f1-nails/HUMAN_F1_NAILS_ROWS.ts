import type { IAutoMovieHumanF1Nails } from "@automovie/interface";

import { HUMAN_F1_NAIL_PLATE } from "../f1-nails-data/HUMAN_F1_NAIL_PLATE";
import { createHumanF1FingernailRow } from "../f1-nails-data/createHumanF1FingernailRow";
import { createHumanF1ToenailRow } from "../f1-nails-data/createHumanF1ToenailRow";

/** The rows, one per digit of a side. */
export const HUMAN_F1_NAILS_ROWS: readonly IAutoMovieHumanF1Nails.IRow[] = [
  createHumanF1FingernailRow(
    "finger.thumb",
    "thumb.distal",
    13.2 / 18.8,
    9.6 / 13.2,
    0.48,
  ),
  createHumanF1FingernailRow(
    "finger.index",
    "index.distal",
    11.1 / 15.4,
    7.4 / 11.1,
    0.47,
  ),
  createHumanF1FingernailRow(
    "finger.middle",
    "middle.distal",
    11.5 / 15.1,
    7.3 / 11.5,
    0.47,
  ),
  createHumanF1FingernailRow(
    "finger.ring",
    "ring.distal",
    10.7 / 14.4,
    6.8 / 10.7,
    0.45,
  ),
  createHumanF1FingernailRow(
    "finger.pinky",
    "pinky.distal",
    8.8 / 12.0,
    5.2 / 8.8,
    0.42,
  ),
  createHumanF1ToenailRow(
    "toe.big",
    "bigtoe.distal",
    0.58,
    0.81,
    null,
    0.60,
    0.343,
  ),
  createHumanF1ToenailRow(
    "toe.index",
    "indextoe.distal",
    0.66,
    0.87,
    null,
    HUMAN_F1_NAIL_PLATE,
    0.317,
  ),
  createHumanF1ToenailRow(
    "toe.middle",
    "middletoe.distal",
    0.66,
    1.05,
    null,
    HUMAN_F1_NAIL_PLATE,
    0.317,
  ),
  createHumanF1ToenailRow(
    "toe.ring",
    "ringtoe.distal",
    0.63,
    1.03,
    null,
    HUMAN_F1_NAIL_PLATE,
    0.317,
  ),
  createHumanF1ToenailRow(
    "toe.little",
    "littletoe.distal",
    0.52,
    0.81,
    null,
    HUMAN_F1_NAIL_PLATE,
    0.317,
  ),
];
