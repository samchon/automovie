import type { PrepareSplitForkSkinField } from "./PrepareSplitForkSkinField";
import { prepareSplitForkSkinWindow } from "./prepareSplitForkSkinWindow";

export function stationWindow(
  u: number,
  limit: number,
): PrepareSplitForkSkinField {
  const [w, d, dd]: [number, number, number] = prepareSplitForkSkinWindow(
    u,
    limit / 2,
    limit,
  );
  return [w, d, 0, dd, 0, 0];
}
