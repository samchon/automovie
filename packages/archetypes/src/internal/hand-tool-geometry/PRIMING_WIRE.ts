import { PRIMING_WIRE_DIAMETER } from "./PRIMING_WIRE_DIAMETER";
import { PRIMING_WIRE_FIELD_STEM } from "./PRIMING_WIRE_FIELD_STEM";
import { PRIMING_WIRE_RING_DIAMETER } from "./PRIMING_WIRE_RING_DIAMETER";

/**
 * Field prop dimensions from the 1862 Ordnance Manual, p. 134.
 * https://archive.org/details/ordnancemanualfo00unitrich
 * The listed weight applies to the longer garrison wire.
 */
export const PRIMING_WIRE = {
  wire: PRIMING_WIRE_DIAMETER,
  ring: PRIMING_WIRE_RING_DIAMETER,
  field: PRIMING_WIRE_FIELD_STEM,
} as const;
