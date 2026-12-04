import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/** Name a placed hold with its complete offset from its bearing site. */
export function stagedHangHoldName(
  site: string,
  place: IAutoMovieMotionHumanBase.IHoldTarget,
): string {
  if (place.type !== "offset") return site;
  const { position, rotation } = place.transform;
  return `${site}@${position.x},${position.y},${position.z}:${rotation.x},${rotation.y},${rotation.z},${rotation.w}:${place.axes ?? "of"}`;
}
