import { AutoMovieGeometrySolidVector as V } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IPrepareSplitForkSkinFork } from "./IPrepareSplitForkSkinFork";
import type { PrepareSplitForkSkinField } from "./PrepareSplitForkSkinField";
import type { PrepareSplitForkSkinJet } from "./PrepareSplitForkSkinJet";
import type { PrepareSplitForkSkinPair } from "./PrepareSplitForkSkinPair";
import { prepareSplitForkSkinDot } from "./prepareSplitForkSkinDot";
import { prepareSplitForkSkinWindow } from "./prepareSplitForkSkinWindow";

export function prepareSplitForkSkinPlaneWindow(
  chart: IPrepareSplitForkSkinFork,
  jet: PrepareSplitForkSkinJet,
  radius: number,
): PrepareSplitForkSkinField {
  const p: PrepareSplitForkSkinPair = chart.plane(V.sub(jet.p, chart.origin));
  const square: number = prepareSplitForkSkinDot(p, p);
  const [w, first, second]: [number, number, number] = prepareSplitForkSkinWindow(
    square,
    (0.3 * radius) ** 2,
    radius * radius,
  );
  if (first === 0 && second === 0) return [w, 0, 0, 0, 0, 0];
  const u: PrepareSplitForkSkinPair = chart.plane(jet.u);
  const v: PrepareSplitForkSkinPair = chart.plane(jet.v);
  const du: number = 2 * prepareSplitForkSkinDot(p, u);
  const dv: number = 2 * prepareSplitForkSkinDot(p, v);
  return [
    w,
    first * du,
    first * dv,
    second * du * du + 2 * first * (prepareSplitForkSkinDot(u, u) + prepareSplitForkSkinDot(p, chart.plane(jet.uu))),
    second * du * dv + 2 * first * (prepareSplitForkSkinDot(u, v) + prepareSplitForkSkinDot(p, chart.plane(jet.uv))),
    second * dv * dv + 2 * first * (prepareSplitForkSkinDot(v, v) + prepareSplitForkSkinDot(p, chart.plane(jet.vv))),
  ];
}
