import type {
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
} from "@automovie/interface";

export function solidBodyEnded(
  body: IAutoMovieSolidBody.IBody,
  index: number,
  kind: "start" | "end",
): boolean {
  return body.faces[index]!.cycles.some(
    (cycle: IAutoMovieSolidCycle.ICycle): boolean => cycle.kind === kind,
  );
}
