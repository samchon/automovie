import { smootherstep } from "../unit-step/smootherstep";
import { smootherstepAcceleration } from "../unit-step/smootherstepAcceleration";
import { smootherstepRate } from "../unit-step/smootherstepRate";

export function prepareSplitForkSkinWindow(
  x: number,
  inside: number,
  outside: number,
): [number, number, number] {
  if (x <= inside) return [1, 0, 0];
  if (x >= outside) return [0, 0, 0];
  const width: number = outside - inside;
  const t: number = (x - inside) / width;
  return [
    smootherstep(1 - t),
    -smootherstepRate(t) / width,
    -smootherstepAcceleration(t) / (width * width),
  ];
}
