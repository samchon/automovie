import { powBinary64 } from "../binary64/binary64Operations";

export function prepareSplitForkSkinWindow(
  x: number,
  inside: number,
  outside: number,
): [number, number, number] {
  if (x <= inside) return [1, 0, 0];
  if (x >= outside) return [0, 0, 0];
  const width: number = outside - inside;
  const t: number = (x - inside) / width;
  const r: number = 1 - t;
  return [
    powBinary64(r, 3) * (1 + 3 * t + 6 * t * t),
    (-30 * t * t * r * r) / width,
    (-60 * t * r * (1 - 2 * t)) / (width * width),
  ];
}
