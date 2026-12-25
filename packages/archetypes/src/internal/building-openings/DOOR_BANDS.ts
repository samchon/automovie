import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { DOOR_LEAF } from "./DOOR_LEAF";
import { DOOR_SWING } from "./DOOR_SWING";

/**
 * The band of each free dimension of a door, by hardware and for a sliding
 * door, with the source it was read at; `AutoMovieArchetypeDoor.BANDS` is this table.
 */
export const DOOR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeDoor.Hardware | "sliding",
    Readonly<
      Partial<Record<AutoMovieArchetypeDoor.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  lever: {
    ...DOOR_LEAF,
    swing: DOOR_SWING,
    hardwareHeight: AutoMovieArchetypeBand.metres(
      ADA_RANGES.hardware.low,
      ADA_RANGES.hardware.high,
      ADA_RANGES.hardware.source,
    ),
    latchTurn: AutoMovieArchetypeBand.of(
      "degrees",
      45,
      78,
      {
        type: "web",
        title: "Hampton Products, PPR Levers Degree of Motion",
        address: "https://hampton-products.zendesk.com/hc/en-us/articles/360052645693-PPR-Levers-Degree-of-Motion",
        reads: "a lever turns 45 to 78 degrees to draw the latch",
      },
    ),
  },
  knob: {
    ...DOOR_LEAF,
    swing: DOOR_SWING,
    hardwareHeight: AutoMovieArchetypeBand.metres(
      ADA_RANGES.hardware.low,
      ADA_RANGES.hardware.high,
      ADA_RANGES.hardware.source,
    ),
  },
  plate: {
    ...DOOR_LEAF,
    swing: DOOR_SWING,
  },
  sliding: {
    ...DOOR_LEAF,
    hardwareHeight: AutoMovieArchetypeBand.metres(
      ADA_RANGES.hardware.low,
      ADA_RANGES.hardware.high,
      ADA_RANGES.hardware.source,
    ),
  },
};
