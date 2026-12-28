import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMassPart } from "./IMassPart";
import { readLinkFrame } from "./readLinkFrame";

/**
 * Read where the centre of the parts of a mass lies at one second, without their rates.
 *
 * @param parts At least one.
 */
export function readMassCentre(
  parts: readonly IMassPart[],
  placing: IBodyPlacing,
): IAutoMovieStagingResult<{ readonly mass: number; readonly centre: Vector }> {
  const mass: number = parts.reduce((sum, one) => sum + one.mass, 0);
  const sweeps = new Map<number, AutoMovieKinematicsTreeSweep.ISweep>();
  let centre: Vector = { x: 0, y: 0, z: 0 };
  for (const { body, link, mass: own, at } of parts) {
    let sweep = sweeps.get(body);
    if (sweep === undefined) {
      const placed = placing.now(body);
      if (!placed.success) return placed;
      sweep = placed.value;
      sweeps.set(body, sweep);
    }
    const { position, rotation }: IAutoMovieRigidTransform = readLinkFrame(
      sweep.frames,
      link,
    );
    centre =
      V.addScaled(centre, V.add(position, Q.rotateVector(rotation, at.position)), own / mass);
  }
  return { success: true, value: { mass, centre } };
}
