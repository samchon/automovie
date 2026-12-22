import type { IBinding } from "../binding/IBinding";

/** Whether a placement follows a performer. Any other one is a function of the clock alone. */
export function framesPerformer(placement: IBinding["shot"]["placement"]): boolean {
  if (placement.type === "fixed" || placement.type === "path") return false;
  return placement.type !== "aim" || (placement.target.type !== "point" && placement.target.type !== "path");
}
