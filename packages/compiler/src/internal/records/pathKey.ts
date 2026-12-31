import type { IRead } from "./IRead";

/** Keep field names, indices and id selectors distinct at every depth. */
export function pathKey(path: IRead["path"]): string {
  let out: string = "";
  for (let i: number = 0; i < path.length; ++i) {
    const step = path[i]!;
    if (i > 0) out += "/";
    if (typeof step === "object") out += `#${step.id.length}:${step.id}`;
    else if (typeof step === "number") out += Object.is(step, -0) ? "n:-0" : `n:${step}`;
    else out += `s:${step.length}:${step}`;
  }
  return out;
}
