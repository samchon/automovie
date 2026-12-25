import { AutoMovieArchetypeSeat } from "@automovie/archetypes";

import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";

/** A stool or an armchair whose middle is some metres ahead of the origin. It never moves. Its site `seat` bears a sitter. */
export function seatOf({ id = seatOf.ID, kind = "stool", z = 0 }: seatOf.ISeat = {}): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeSeat.create({ location: here(), id, kind, seatHeight: seatOf.HEIGHT, ...SIZES[kind] }), at: { x: 0, y: 0, z }, fixed: true });
}
export namespace seatOf {
  /** Id of a seat that is not named. */
  export const ID: string = "stool";

  /** Metres from the ground to its top, about as high as the hollow of the knee. */
  export const HEIGHT: number = AutoMovieArchetypeSeat.REFERENCE.stool.seatHeight!;

  export type Kind = "stool" | "armchair";

  export interface ISeat {
    readonly id?: string;
    readonly kind?: Kind;
    readonly z?: number;
  }

  /** What bears a sitter. */
  export const TOP = onPart(ID, "seat");
}

/** Chosen, beside what the model takes for its kind. The arms of the armchair are as long as its seat, so hands bear beside the thighs. */
const SIZES = {
  stool: { mass: 4 },
  armchair: { mass: 14, seatWidth: 0.5, seatDepth: 0.43, armHeight: 0.21, armLength: 0.43 },
} as const satisfies Record<seatOf.Kind, object>;
