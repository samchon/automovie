import type { ICartBody } from "../../wheeled-carriages/ICartBody";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import type { ICartOutfit } from "./ICartOutfit";

/** An open body on its axles, with the edge that the wheels, the pole and the shafts have to pass. */
export interface ICartStand
  extends
    Omit<ICartOutfit, "constraints">,
    Pick<ICartBody, "half" | "front" | "under" | "constraints"> {
  /** The width of a bolster under it, metres. */
  readonly bolster: PartMeasure;

  /** The upper front corner of its floor on the left, from which a shaft is strutted. */
  readonly corner: PartPoint;
}
