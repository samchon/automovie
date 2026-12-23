import type { IAutoMovieSolidCycle } from "@automovie/interface";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";

export function solidBodyEnded(
  body: IAutoMovieSolidBody.IBody,
  index: number,
  kind: "start" | "end",
): boolean {
  return body.faces[index]!.cycles.some(
    (cycle: IAutoMovieSolidCycle.ICycle): boolean => cycle.kind === kind,
  );
}
