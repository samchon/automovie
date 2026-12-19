import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { combine } from "../model-laws/combine";
import { PRIMING_WIRE_DIAMETER } from "./PRIMING_WIRE_DIAMETER";
import { PRIMING_WIRE_FIELD_STEM } from "./PRIMING_WIRE_FIELD_STEM";
import { PRIMING_WIRE_GARRISON_MASS } from "./PRIMING_WIRE_GARRISON_MASS";
import { PRIMING_WIRE_GARRISON_STEM } from "./PRIMING_WIRE_GARRISON_STEM";
import { PRIMING_WIRE_RING_DIAMETER } from "./PRIMING_WIRE_RING_DIAMETER";
import { PRIMING_WIRE_RING_LENGTH } from "./PRIMING_WIRE_RING_LENGTH";

/**
 * A field gun's priming wire as the 1862 Ordnance Manual gives it (p. 134,
 * https://archive.org/details/ordnancemanualfo00unitrich): "iron wire 0.175
 * inch diameter, formed with a ring 2 inches diameter at the head, and pointed;
 * length of stem, for siege and garrison guns, 14 inches; length for
 * field-guns, 8 inches. Weight 0.08 lb. for garrison guns." Its `mass` is the
 * field wire's, a derivation: the garrison wire's weight scaled by the length
 * of wire in each, ring and stem. Read by `declareStagePrimingWire` and
 * `PRIMING_WIRE_BANDS`.
 */
export const PRIMING_WIRE: Readonly<
  Record<"wire" | "ring" | "field" | "mass", number>
> = {
  wire: PRIMING_WIRE_DIAMETER,
  ring: PRIMING_WIRE_RING_DIAMETER,
  field: PRIMING_WIRE_FIELD_STEM,
  mass: AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { mass: 1, field: 1, garrison: -1 } }] },
    {
      mass: PRIMING_WIRE_GARRISON_MASS,
      field: combine([1, PRIMING_WIRE_FIELD_STEM], [1, PRIMING_WIRE_RING_LENGTH]),
      garrison: combine(
        [1, PRIMING_WIRE_GARRISON_STEM],
        [1, PRIMING_WIRE_RING_LENGTH],
      ),
    },
  ),
};
