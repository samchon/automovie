import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;
type Law = IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type Laws = Readonly<Partial<Record<Dimension, Law>>>;

const height = quantity<Dimension>("height");
const shaftLength = quantity<Dimension>("shaftLength");
const headLength = quantity<Dimension>("headLength");
const halfHead = scaled(0.5, quantity<Dimension>("headWidth"));

/** A share of the prop's height. */
const part = (share: number): Law => scaled(share, height);

/** A shaft a hand closes round and a hold of one hand, thinner on a short prop. */
const HELD: Laws = {
  shaftDiameter: { operator: "min", left: 0.04, right: part(0.06) },
  gripLength: { operator: "min", left: 0.14, right: part(0.22) },
};

/** A rounded upright head whose core runs into it by its own radius. */
const upright = (length: number, width: number): Laws => ({
  ...HELD,
  headLength: part(length),
  headWidth: part(width),
  shaftLength: sum(difference(height, headLength), halfHead),
  gripHeight: part(0.4),
});

/** A flat blade on the shaft's end, held in two places. */
const bladed = (length: number, width: number): Laws => ({
  ...HELD,
  headLength: part(length),
  headWidth: part(width),
  headDepth: part(0.024),
  shaftLength: difference(height, headLength),
  gripHeight: scaled(0.5, shaftLength),
  gripLower: scaled(0.3, shaftLength),
  gripUpper: scaled(0.7, shaftLength),
});

/**
 * How each outline's sizes follow its height where the author measures none.
 * All shares are authored for stage props and measure no historical piece.
 */
export const STAGE_SHAFT_LAWS: Readonly<
  Record<AutoMovieArchetypeStageWeaponProp.Kind, Laws>
> = {
  mace: {
    ...HELD,
    headWidth: part(0.23),
    shaftLength: difference(height, halfHead),
    gripHeight: part(0.4),
  },
  pike: upright(0.247, 0.054),
  shuo: upright(0.372, 0.104),
  halberd: {
    ...upright(0.247, 0.054),
    headDepth: part(0.024),
    axeReach: part(0.2),
    axeLength: part(0.19),
    axeHeight: part(0.83),
    hookReach: part(0.08),
  },
  longBlade: bladed(0.38, 0.064),
  crescentBlade: bladed(0.38, 0.118),
  sideBlade: {
    ...bladed(0.31, 0.042),
    sideReach: part(0.102),
    sideLength: part(0.165),
  },
  serpentBlade: bladed(0.38, 0.081),
  offsetHammer: {
    ...HELD,
    headLength: part(0.2),
    headWidth: part(0.24),
    headDepth: part(0.095),
    headOffset: part(0.06),
    shaftLength: difference(height, headLength),
    gripHeight: part(0.4),
  },
  linked: {
    ...HELD,
    headWidth: part(0.22),
    shaftLength: part(0.5),
    linkDiameter: scaled(0.32, quantity<Dimension>("shaftDiameter")),
    gripHeight: part(0.25),
  },
};
