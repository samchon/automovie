import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { requireValue } from "./requireValue";

/** Keep the motion findings when a required display product is unavailable. */
export function captureFigures(
  compiler: AutoMovieCompiler,
  reader: IAutoMoviePerformanceReader,
  bodies: ReadonlyMap<string, IAutoMovieHumanInput>,
  capture: Omit<IMotionCaptureCase, "performers">,
): IMotionCaptureCase {
  const diagnostics = [...(capture.diagnostics ?? [])];
  const performers: IMotionCaptureCase.IPerformer[] = [];
  const missing: string[] = [];
  for (const [id, body] of bodies) {
    const bones = compiler.model.product(body, { type: "polygonBind" });
    if (!bones.success) diagnostics.push(...bones.errors);
    diagnostics.push(...(bones.warnings ?? []));
    if (bones.value === null) {
      missing.push(`${id}.polygonBind`);
      continue;
    }
    performers.push({
      id, body: { id: body.id, bones: bones.value },
      pose(filmSecond) {
        const actor = requireValue(reader.read({ filmSecond })).performers.find((row) => row.id === id);
        if (!actor?.polygon) throw new Error(`Missing polygon placements for ${id}.`);
        const compression = actor.motion?.pose.compression;
        return { posed: [...actor.polygon], ...(compression === undefined ? {} : { compression }) };
      },
    });
  }
  if (missing.length)
    return {
      name: capture.name, times: [], performers: [], diagnostics,
      verdicts: [
        ...(capture.verdicts ?? []),
        { name: "display products", passed: false, detail: missing.join(", ") },
      ],
    };
  return { ...capture, performers, diagnostics };
}
