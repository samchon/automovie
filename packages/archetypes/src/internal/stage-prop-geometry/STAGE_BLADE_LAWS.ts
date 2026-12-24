import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { STAGE_FENCING_PROP_SABRE_EDGE } from "./STAGE_FENCING_PROP_SABRE_EDGE";
import { STAGE_LONGSWORD_SHARES } from "./STAGE_LONGSWORD_SHARES";
import { STAGE_PRACTICE_SWORD_PROP_EDGE } from "./STAGE_PRACTICE_SWORD_PROP_EDGE";

type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;
type Law = IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type Laws = Readonly<Partial<Record<Dimension, Law>>>;

/** A share of the prop's length. */
const part = (share: number): Law =>
  scaled(share, quantity<Dimension>("length"));

/** A hand closes round 32 mm at most, and a short prop's handle is thinner. */
const HANDLE: Laws = {
  gripDiameter: { operator: "min", left: 0.032, right: part(0.042) },
};

/** A round blade is as thick as it is wide. */
const ROUND: Laws = {
  bladeThickness: scaled(1, quantity<Dimension>("bladeWidth")),
};

/**
 * A bell round the fingers, on a padded blade that narrows to its cap. The cap
 * is a share of the blade, so a slim foil's is as slim.
 */
const fencing = (width: number, guard: number): Laws => ({
  ...HANDLE,
  ...ROUND,
  gripLength: part(0.17),
  bladeWidth: part(width),
  shoulderWidth: scaled(0.9, quantity<Dimension>("bladeWidth")),
  shoulder: part(0.9),
  tipDiameter: scaled(0.8, quantity<Dimension>("bladeWidth")),
  guardWidth: part(guard),
  guardDepth: part(0.035),
  guardThickness: part(0.01),
});

/**
 * How each silhouette's sizes follow its length where the author measures none.
 * All shares are authored for stage props and measure no real weapon.
 */
export const STAGE_BLADE_LAWS: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, Laws>
> = {
  foil: fencing(0.022, 0.092),
  epee: fencing(0.034, 0.146),
  sabre: {
    ...fencing(0.036, 0.116),
    bladeThickness: scaled(0.7, quantity<Dimension>("bladeWidth")),
    edgeStart: part(STAGE_FENCING_PROP_SABRE_EDGE[0]),
    bowReach: scaled(
      0.5,
      difference(
        quantity<Dimension>("guardWidth"),
        quantity<Dimension>("guardThickness"),
      ),
    ),
  },
  shinai: {
    ...HANDLE,
    ...ROUND,
    gripLength: part(0.26),
    bladeWidth: part(0.042),
    shoulderWidth: scaled(0.9, quantity<Dimension>("bladeWidth")),
    shoulder: part(0.9),
    tipDiameter: scaled(0.86, quantity<Dimension>("bladeWidth")),
    guardWidth: part(0.094),
    guardThickness: part(0.012),
    edgeStart: part(STAGE_PRACTICE_SWORD_PROP_EDGE[0]),
    bindingWidth: part(0.03),
  },
  longsword: {
    ...HANDLE,
    gripLength: part(STAGE_LONGSWORD_SHARES.gripLength),
    bladeWidth: part(STAGE_LONGSWORD_SHARES.bladeWidth),
    bladeThickness: part(STAGE_LONGSWORD_SHARES.bladeThickness),
    shoulderWidth: scaled(0.85, quantity<Dimension>("bladeWidth")),
    shoulder: part(0.92),
    tipDiameter: scaled(0.5, quantity<Dimension>("bladeWidth")),
    guardWidth: part(0.2),
    guardThickness: part(STAGE_LONGSWORD_SHARES.guardThickness),
    edgeStart: part(0.3),
  },
};
