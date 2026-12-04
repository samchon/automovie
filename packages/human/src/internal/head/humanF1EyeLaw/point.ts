import type { P2 } from "./P2";
import type { IEye } from "./IEye";
import { margin } from "./margin";

export function point(eye: IEye, degrees: number, blink: number = 0): P2 {
  const r: number = margin(eye, degrees, blink);
  return [
    -r * Math.cos((degrees * Math.PI) / 180),
    r * Math.sin((degrees * Math.PI) / 180),
  ];
}
