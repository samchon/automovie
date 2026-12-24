import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "./FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";
import { FOREST_AXE_HEAD_THICKNESS } from "./FOREST_AXE_HEAD_THICKNESS";
import { LONG_IMPLEMENT_DRAW_ROD_GRIP } from "./LONG_IMPLEMENT_DRAW_ROD_GRIP";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/**
 * Sizes a long implement takes where its author states none, metres and
 * degrees. A fishing rod's hold is the published recommendation, an axe head's
 * thickness the retailer's and a field gun's implements the manual's; the rest
 * are authored.
 */
export const LONG_IMPLEMENT_REFERENCE: Readonly<
  Partial<
    Record<
      LongImplementDrawKind,
      Readonly<Partial<Record<LongImplementDrawDimension, number>>>
    >
  >
> = {
  broom: { headHeight: 0.08, headDepth: 0.05 },
  mop: { headHeight: 0.03, headDepth: 0.12, swivel: 80 },
  shovel: {
    bladeHeight: 0.29,
    gripHeight: 0.1,
    sheet: 0.002,
    dish: 0.025,
    step: 0.015,
  },
  fishingRod: {
    gripLength: LONG_IMPLEMENT_DRAW_ROD_GRIP,
    blankDiameter: 0.006,
  },
  forestAxe: {
    headThickness: FOREST_AXE_HEAD_THICKNESS,
    bitThickness: 0.001,
    bow: 0,
  },
  spongeRammer: {
    rammerLength: FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer,
    rammerDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.rammerDiameter,
    neckDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.neckDiameter,
    spongeLength: FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge,
    spongeDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.spongeDiameter,
    loops: FIELD_IMPLEMENTS_SPONGE_RAMMER.loops,
    woolMass: FIELD_IMPLEMENTS_SPONGE_RAMMER.wool,
  },
  worm: {
    ironLength: FIELD_IMPLEMENTS_WORM.iron,
    socketLength: FIELD_IMPLEMENTS_WORM.socket,
    socketDiameter: FIELD_IMPLEMENTS_WORM.socketDiameter,
    neckDiameter: FIELD_IMPLEMENTS_WORM.neckDiameter,
    coilDiameter: FIELD_IMPLEMENTS_WORM.circle,
    branchDiameter: FIELD_IMPLEMENTS_WORM.branchDiameter,
    ironMass: FIELD_IMPLEMENTS_WORM.wormMass,
  },
  trailHandspike: {
    footLength: FIELD_IMPLEMENTS_HANDSPIKE.conical,
    lowerDiameter: FIELD_IMPLEMENTS_HANDSPIKE.lower,
    largestDiameter: FIELD_IMPLEMENTS_HANDSPIKE.largest,
    upperDiameter: FIELD_IMPLEMENTS_HANDSPIKE.upper,
    stopHeight: FIELD_IMPLEMENTS_HANDSPIKE.stop,
    stopReach: FIELD_IMPLEMENTS_HANDSPIKE.stopReach,
  },
};
