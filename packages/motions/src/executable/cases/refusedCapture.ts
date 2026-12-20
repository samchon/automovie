import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";

/** Keep a planning failure visible even when the factory itself cannot load. */
export function refusedCapture(name: string, error: unknown): IMotionCaptureCase {
  return {
    name,
    times: [{ time: 0, label: "refused" }],
    performers: [],
    verdicts: [
      {
        name: "planned",
        passed: false,
        detail: error instanceof Error ? error.message : String(error),
      },
    ],
  };
}
