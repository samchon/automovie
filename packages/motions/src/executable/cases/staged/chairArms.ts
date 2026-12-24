import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { tilted } from "../../../internal/whole-body/tilted";
import type { handCase } from "./handCase";
import { seatOf } from "./seatOf";

/** Where the hands of a sitter bear, as `meets` of a position. */
export namespace chairArms {
  /** Both palms on the arms of the armchair, some metres ahead of their middle. */
  export function palms(ahead: number = 0.1): NonNullable<handCase.IStroke["meets"]> {
    return SIDES.map((side) => [`${side}Palm`, facing(shifted(onPart(seatOf.ID, `${side}Arm`), { z: ahead })), tilted(35)] as const);
  }

  /** Both palms on the thighs. */
  export function onThighs(): NonNullable<handCase.IStroke["meets"]> {
    return SIDES.map((side) => [`${side}Palm`, facing(onPart("a", `${side}ThighFront`)), tilted(50)] as const);
  }
}
