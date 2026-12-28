import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";

/**
 * What a cricket bat measures where its author says nothing.
 *
 * The length, width, depth and edges take the Laws' bound, which no other bat
 * has to keep. No source states how its back, face and shoulders run, which is
 * estimated.
 *
 * @reference [MCC, Laws of Cricket, 2017 Code 3rd Edition 2022, Law 5](https://www.lords.org/getmedia/81bd1d01-c7e7-42f6-ac70-80473a050c32/Laws-of-Cricket-2017-Code-3rd-Edition-2022_1.docx):
 *   a bat at most 96.52 cm long, 10.8 cm wide and 6.7 cm deep, its edges at most
 *   4.0 cm
 */
export const CRICKET_BAT_REFERENCE = {
  length: 0.9652,
  width: 0.108,
  depth: 0.067,
  edge: 0.04,
  swell: 0.2,
  toeDepth: 0.035,
  shoulder: 0.03,
  shoulderDepth: 0.035,
  camber: 0.002,
  bow: 0.012,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeCricketBat.Dimension, number>>
>;
