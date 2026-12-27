import type { readHumanSkinMeasures } from "./readHumanSkinMeasures";

interface IFailedCut extends Error {
  readonly readings: Partial<ReturnType<typeof readHumanSkinMeasures>>;
}

/** A failed survey still reports all sizes independent of its missing tape. */
export function failHumanSurveyCut(cause: unknown, readings: IFailedCut["readings"]): IFailedCut {
  return Object.assign(new Error(cause instanceof Error ? cause.message : String(cause), { cause }), { readings });
}
