import { compileEnteredGripDrive } from "../part-composition/compileEnteredGripDrive";

/** A page reaches its authored angle before the hand withdraws. */
export const preparePageDrive: ReturnType<
  typeof compileEnteredGripDrive<"approach" | "pageHeld" | "pageTurned">
> = compileEnteredGripDrive<"approach" | "pageHeld" | "pageTurned">(
  "turnPage",
  "pageTurned",
);
