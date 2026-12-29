import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareRoomLocator } from "./prepareRoomLocator";

/**
 * Resolve which compiled room or enclosed region contains a world-space `point`
 * (#8812 / #8835), delegating to `prepareRoomLocator` without duplicating logic.
 */
export function roomOfPoint(
  regions: Parameters<typeof prepareRoomLocator>[0],
  point: IAutoMovieVector3,
): {
  readonly spaceId: string;
  readonly enclosed: boolean;
} | null {
  return prepareRoomLocator(regions).at(point);
}
