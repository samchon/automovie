import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

const IDENTITY_TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function toRigid(frame: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}

/**
 * Project compiled riding places from `IAutoMovieGeometryPartSpaceCompiled` into Kinematics
 * environment-rig moving link descriptors (`AutoMovieKinematicsRigMaking.IRidingPlace`),
 * folding each carrying port's rest transform into `carrierWorldFrame` and `worldFrame` (#8811).
 */
export function buildEnvironmentRidingPlaces(
  placed: IAutoMovieGeometryPartSpaceCompiled,
): readonly AutoMovieKinematicsRigMaking.IRidingPlace[] {
  const rides = placed.ridingPlaces;
  if (!rides || rides.length === 0) return [];
  const occByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOccurrence>();
  for (const occ of placed.occurrences) occByKey.set(JSON.stringify(occ.path), occ);

  const out: AutoMovieKinematicsRigMaking.IRidingPlace[] = [];
  for (const ride of rides) {
    const carrierOcc = occByKey.get(JSON.stringify(ride.part));
    let carrierWorld: IAutoMovieTransform = carrierOcc
      ? carrierOcc.worldFrame
      : IDENTITY_TRANSFORM;
    if (
      carrierOcc !== undefined &&
      ride.port !== null &&
      Object.hasOwn(carrierOcc.compiled.ports, ride.port)
    ) {
      carrierWorld = AutoMovieGeometryTransform.compose(
        carrierOcc.worldFrame,
        carrierOcc.compiled.ports[ride.port]!.restFrame,
      );
    }
    const carrierWorldFrame: IAutoMovieRigidTransform = toRigid(carrierWorld);
    const worldFrame: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(carrierWorldFrame)(
        ride.restOffset,
      );
    out.push({
      path: ride.path,
      parentPath: ride.parentPath,
      restOffset: ride.restOffset,
      carrierWorldFrame,
      worldFrame,
    });
  }
  return out;
}
