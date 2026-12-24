import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { DINGHY_EXTENSION } from "./DINGHY_EXTENSION";
import { DINGHY_FLOOR } from "./DINGHY_FLOOR";

/**
 * A two-person training dinghy's sizes that its maker does not publish, metres and
 * degrees, where its author states none. Every figure is authored.
 */
export const DINGHY_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeDinghy.Dimension, number>>
> = {
  rim: 0.31,
  draft: 0.2,
  bilge: 0.06,
  plank: 0.017,
  floorHeight: DINGHY_FLOOR,
  floorBoard: 0.055,
  floorWidth: 0.7,
  gooseneck: 1.18,
  mastDiameter: 0.09,
  boomDiameter: 0.072,
  boomSwing: 65,
  jibClewAhead: 0.12,
  jibClewHeight: 0.75,
  jibSwing: 20,
  boardChord: 0.29,
  boardThickness: 0.046,
  boardDepth: 0.45,
  boardAhead: 0.44,
  trunkTop: 0.25,
  rudderChord: 0.29,
  rudderThickness: 0.049,
  rudderDepth: 0.55,
  rudderGap: 0.03,
  rudderTurn: 40,
  tillerLength: 0.87,
  extension: DINGHY_EXTENSION,
  gripDiameter: 0.034,
  sheetDiameter: 0.016,
  sheetTail: 0.6,
  helmDeckAstern: 0.3,
  crewDeckAhead: 0.34,
  deckDepth: 0.76,
};
