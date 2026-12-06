import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN } from "../reference-frames/ORIGIN";
import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockFaceScreen } from "./ISockFaceScreen";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import type { ISockSweptFace } from "./ISockSweptFace";
import { padSockFacePoints } from "./padSockFacePoints";
import { prepareSockSweptFace } from "./prepareSockSweptFace";

/**
 * Find the first screened pair that enters a swept sock face too deeply.
 *
 * A pair fails below the film's rigid tolerance. The face's endpoint vertices, padded by half the film's refinement, bound
 * every point the face sweeps between two cloth samples. A separating plane
 * for those points clears their hull, so the hull is built and exact signed
 * contact read only for the pairs no plane certifies, in screen order. Jolt
 * ends its closest-point search the same way once a support plane separates
 * the pair beyond the distance asked for (JoltPhysics 7f019b7,
 * Jolt/Geometry/GJKClosestPoint.h:GJKClosestPoint::GetClosestPoints, MIT).
 *
 * @param observed Every displayed second's limb solids, by probe.
 * @param solids The admitted solids `placeSockSolids` placed for the screens.
 */
export function readSockFaceClearance(
  screen: ISockFaceScreen,
  probes: readonly ISockFaceProbe[],
  observed: readonly (readonly ISockObservedSolid[])[],
  solids: readonly (readonly (AutoMovieEnginePhysicsGjkTypes.IAdmittedSolid | undefined)[])[],
  queries: AutoMovieEnginePhysicsGjkTypes.IAdmittedQueries,
): { success: true } | { success: false; probe: number; distance: number } {
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const { position } = screen;
  const points: IAutoMovieVector3[] = padSockFacePoints(
    screen.endpoints,
    position,
  );
  const cloud: AutoMovieEnginePhysicsGjkTypes.IAdmittedSolid | undefined =
    queries.admit({
      points: points.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(position, point),
      ),
      radius: 0,
    });
  const uncertain: ISockFaceScreen["pairs"] = screen.pairs.filter(
    ({ probe, observation }): boolean =>
      queries.query(solids[observation]![probe], cloud).lower < refinement,
  );
  if (uncertain.length === 0) return { success: true };
  const pose: IAutoMovieRigidTransform = {
    position,
    rotation: ORIGIN.rotation,
  };
  const cloth: ISockSweptFace = prepareSockSweptFace(points, pose);
  for (const { probe, observation } of uncertain) {
    const limb: ISockObservedSolid = observed[observation]![probe]!;
    const distance: number = AutoMovieEnginePhysics.readShapePairContact(
      probes[probe]!.geometry,
      cloth.geometry,
      limb.pose,
      pose,
      [limb.bounds, cloth.bounds],
    ).distance;
    if (distance < -AutoMovieEngineFilmTolerance.RIGID)
      return { success: false, probe, distance };
  }
  return { success: true };
}
