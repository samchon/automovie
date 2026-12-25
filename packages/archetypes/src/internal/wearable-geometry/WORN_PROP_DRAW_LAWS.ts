import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

const size = (dimension: WornPropDrawDimension) => ({ dimension }) as const;

/**
 * The estimated law of each lesser size whose author states none. The sizes of
 * a piece that only some watches have, such as a crown's reach, are drawn where
 * that piece is stated.
 */
export const WORN_PROP_DRAW_LAWS: Readonly<
  Record<
    WornPropDrawKind,
    Readonly<
      Partial<
        Record<
          WornPropDrawDimension,
          IAutoMovieModelDeclaration.IArithmetic<WornPropDrawDimension>
        >
      >
    >
  >
> = {
  watch: {
    wristDepth: scaled(1, size("wristDiameter")),
    crownReach: scaled(0.75, size("crownDiameter")),
    bezelDepth: scaled(0.1, size("caseLength")),
    buckleWidth: scaled(1.2, size("strapWidth")),
    buckleLength: scaled(0.5, size("strapWidth")),
    buckleThickness: scaled(1.5, size("thickness")),
    hourLength: scaled(0.65, size("minuteLength")),
    handWidth: scaled(0.08, size("minuteLength")),
    handHeight: scaled(0.03, size("minuteLength")),
  },
  spectacles: {
    templeBend: scaled(0.65, size("depth")),
    templeHold: scaled(0.6, size("templeBend")),
    templeCut: scaled(0.2, size("thickness")),
    templeHeight: scaled(0.7, size("height")),
    tipHeight: scaled(0.3, size("height")),
    noseHeight: scaled(0.4, size("height")),
    padHeight: scaled(2, size("thickness")),
  },
  helmet: {
    browHeight: scaled(0.55, size("height")),
    // The cap over the head is as thick as the wall round it.
    domeHeight: difference(size("height"), size("thickness")),
  },
  hat: {},
};
