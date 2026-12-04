import type { IAutoMovieHumanBodyCalibration } from "@automovie/interface";

export function names(
  calibration: IAutoMovieHumanBodyCalibration,
): Set<string> {
  const out: Set<string> = new Set();
  for (const m of calibration.merges ?? []) {
    out.add(m.blend);
    out.add(m.host);
    out.add(m.part);
  }
  for (const b of calibration.bodies ?? [])
    for (const f of b.faces) out.add(f.chain);
  return out;
}
