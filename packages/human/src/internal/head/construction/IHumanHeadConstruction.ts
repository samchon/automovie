import type { IHumanEyeConstructionParams } from "../eye-construction/IHumanEyeConstructionParams";
import type { IHumanMouthConstructionParams } from "../mouth-construction/IHumanMouthConstructionParams";

/** Neutral anatomy and sampling shared by the face cuts and detached parts. */
export interface IHumanHeadConstruction {
  /** Globe seating and eyelid margins in the head frame. */
  readonly eye: IHumanEyeConstructionParams;

  /** Oral landmarks, lining and detached-part sampling in millimetres. */
  readonly mouth: IHumanMouthConstructionParams;
}
