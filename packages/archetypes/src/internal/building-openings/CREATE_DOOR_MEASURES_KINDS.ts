import { kindsOf } from "../authored-measures/kindsOf";
import type { CreateDoorMeasuresKind } from "./CreateDoorMeasuresKind";

/**
 * Every kind, for a caller that reads one at run time.
 */
export const CREATE_DOOR_MEASURES_KINDS: readonly CreateDoorMeasuresKind[] = kindsOf<CreateDoorMeasuresKind>(
  {
    hinged: true,
    sliding: true,
  },
);
