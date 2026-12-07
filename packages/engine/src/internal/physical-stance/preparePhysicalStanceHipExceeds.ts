import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalStanceHip } from "../../physics/AutoMovieEnginePhysicalStanceHip";
import { preparePhysicalBalanceNearest } from "../physical-balance/preparePhysicalBalanceNearest";

export function preparePhysicalStanceHipExceeds(
  margin: number,
): (input: AutoMovieEnginePhysicalStanceHip.IExceedsInput) => boolean {
  return (input: AutoMovieEnginePhysicalStanceHip.IExceedsInput): boolean => {
    const edge: IAutoMovieVector3 =
    preparePhysicalBalanceNearest(input.support)(
      input.capture,
    );
    const gap: number = Math.hypot(
      input.capture.x - edge.x,
      input.capture.z - edge.z,
    );
    if (gap <= margin) return false;
    const n: IAutoMovieVector3 = {
      x: (input.capture.x - edge.x) / gap,
      y: 0,
      z: (input.capture.z - edge.z) / gap,
    };
    if (gap <= margin + input.reach(n)) return false;
    if (input.previous !== undefined) return gap >= input.previous;
    return (
    (input.capture.x - input.spin.x - edge.x) * n.x +
      (input.capture.z - input.spin.z - edge.z) * n.z >=
    0
  );
  };
}
