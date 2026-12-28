import { difference } from "../authored-measures/difference";
import type { IObjectPart } from "./IObjectPart";

/**
 * A round vessel with a wall and a floor, open at its top, standing on its own origin.
 *
 * @param outline Its outside from the foot at height 0 to the rim, metres.
 * @param wall Thickness of the wall, measured level, metres.
 * @param floor Thickness of the floor, less than the height of the second station.
 * @param more Its place, matter and mass.
 */
export function vesselPiece(
  outline: readonly [IVesselStation, IVesselStation, ...IVesselStation[]],
  wall: IObjectPart.Measure,
  floor: IObjectPart.Measure,
  more: Omit<IObjectPart.IPiece, "shape" | "volume">,
): IObjectPart.IPiece {
  const foot: IVesselStation = outline[0];
  const inner = (radius: IObjectPart.Measure): IObjectPart.Measure =>
    difference<string>(radius, wall);
  return {
    ...more,
    shape: {
      type: "ring",
      profile: [
        { x: 0, y: foot.y },
        ...outline.map(({ y, radius }) => ({ x: radius, y })),
        ...outline
          .slice(1)
          .reverse()
          .map(({ y, radius }) => ({ x: inner(radius), y })),
        { x: inner(foot.radius), y: floor },
        { x: 0, y: floor },
      ],
    },
  };
}

interface IVesselStation {
  readonly y: IObjectPart.Measure;
  readonly radius: IObjectPart.Measure;
}
