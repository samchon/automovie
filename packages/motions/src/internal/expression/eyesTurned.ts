import type { IShown } from "./IShown";

/** Degrees by which both eyes are turned together. Absent, that axis is left open. */
export function eyesTurned(
  { down, left }: { readonly down?: number; readonly left?: number },
): IShown {
  return Object.fromEntries(
    ["leftEye", "rightEye"].flatMap((eye) => [
      ...(down === undefined ? [] : [[`${eye}.flexion`, down]]),
      ...(left === undefined ? [] : [[`${eye}.twist`, left]]),
    ]),
  );
}
