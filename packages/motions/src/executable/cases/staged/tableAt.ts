import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import type { IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";

/** A table that never moves. The middle of its top, the site `top`, lies at the place, and it stands on the ground below. */
export function tableAt(place: IAutoMovieVector3, { id = "table", x = 0.5, z = 0.2, kind = "dining" }: tableAt.ISize = {}): tableAt.ITable {
  return { place, id, x, z, kind };
}
export namespace tableAt {
  /** Its name, half its metres across and ahead, and what it is. */
  export interface ISize {
    readonly id?: string;
    readonly x?: number;
    readonly z?: number;

    /** A table on legs, or a counter on a closed base, which may be too narrow for legs. */
    readonly kind?: "dining" | "workbench" | "counter";
  }

  /** A stated table. Its model is made with the stage, because a rig costs a compilation. */
  export interface ITable extends Required<ISize> {
    readonly place: IAutoMovieVector3;
  }

  export function placed({ place: { x, y, z }, id, kind, ...half }: ITable): IPlacedModel {
    return placeModel({
      declaration: AutoMovieArchetypeTable.create({ location: here(), id, kind, height: y, length: 2 * half.x, depth: 2 * half.z, mass: MASS }), at: { x, y: 0, z }, fixed: true,
    });
  }

  /** A spot on the top, metres from its middle, turned by some degrees about the vertical. */
  export function spot({ x = 0, z = 0 }: Pick<ISize, "x" | "z"> = {}, degrees: number = 0, id: string = "table"): IAutoMovieFrameOffset {
    return shifted(onPart(id, "top"), { x, z }, turnedBy("y", degrees));
  }
}

/** Kilograms, chosen. Nothing moves a table here. */
const MASS: number = 20;
