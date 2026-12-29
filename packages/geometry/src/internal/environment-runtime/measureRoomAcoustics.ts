import type { IAutoMovieEnvironmentRoomFace } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import type { IRoomAcousticsGeometry } from "./IRoomAcousticsGeometry";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { measureRegionVolume } from "./measureRegionVolume";
import { roomFaces } from "./roomFaces";

/**
 * Measure volume (m³), surface area (m²), faces and unclosed sides of any
 * compiled building room or standalone enclosed region (#8812 / #8835).
 *
 * Returns `null` when `spaceId` names no room or enclosed region in `state`.
 */
export function measureRoomAcoustics(
  state: Pick<IEnvironmentState, "layout" | "drawings" | "rooms"> & {
    readonly regions?: readonly {
      readonly spaceId: string;
      readonly enclosed: boolean;
      readonly volumeCubicMeters: number;
      readonly surfaceSquareMeters: number;
      readonly openSides: readonly IRoomOpenSide[];
    }[];
  },
  spaceId: string,
): IRoomAcousticsGeometry | null {
  const room = state.rooms.find((row) => row.spaceId === spaceId);
  const region = state.regions?.find((row) => row.spaceId === spaceId);
  if (!room && !region) return null;

  const faces: IAutoMovieEnvironmentRoomFace[] = roomFaces(state, spaceId);
  const openSides: readonly IRoomOpenSide[] = region?.openSides ?? [];
  const measured = room
    ? measureRegionVolume(room.faces)
    : {
        volumeCubicMeters: region!.volumeCubicMeters,
        surfaceSquareMeters: region!.surfaceSquareMeters,
      };
  const volumeCubicMeters: number =
    region !== undefined ? region.volumeCubicMeters : measured.volumeCubicMeters;
  const surfaceSquareMeters: number =
    region !== undefined ? region.surfaceSquareMeters : measured.surfaceSquareMeters;
  const enclosed: boolean =
    region !== undefined
      ? region.enclosed
      : openSides.length === 0 && volumeCubicMeters > 0;

  return {
    spaceId,
    enclosed,
    volumeCubicMeters,
    surfaceSquareMeters,
    faces,
    openSides,
  };
}
