import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { rigSite, type Rigs } from "../performance/retainedRigs";
import type { FaceSeen } from "./FaceSeen";

const FEATURES = ["leftEye", "rightEye", "mouth"] as const;

/**
 * Prepare how performers see each other's faces.
 *
 * @param rigs The measured bodies.
 * @param read A performer as the actions state them, null where they are absent.
 */
export function prepareFaceSeen(
  rigs: Rigs,
  read: (
    id: string,
    instant: Reader.IInstant,
  ) => Pick<Reader.ISubject, "root" | "bones"> | null,
): FaceSeen {
  return (performer, watched, filmSecond) => {
    const own: Pick<Reader.ISubject, "root" | "bones"> | null = read(
      performer,
      { filmSecond },
    );
    const other: Pick<Reader.ISubject, "root" | "bones"> | null = read(
      watched,
      { filmSecond },
    );
    const rig = rigs.get(watched);
    if (!own?.bones || !other?.bones || !rig) return null;
    const { bones } = own;
    const inverse = Q.inverse(bones[Index.head]!.worldRotation);
    const eyes = [bones[Index.leftEye]!, bones[Index.rightEye]!] as const;
    const between: IAutoMovieVector3 = V.scale(
      V.add(eyes[0].worldPosition, eyes[1].worldPosition),
      0.5,
    );
    /** The angles of a direction from the head, down and to the left. */
    function bearing(ray: IAutoMovieVector3): readonly [number, number] {
      const { x, y, z } = Q.rotateVector(inverse, ray);
      return [
        Math.atan2(-y, Math.hypot(x, z)) / Q.DEG2RAD,
        Math.atan2(x, z) / Q.DEG2RAD,
      ];
    }
    const [down, left] = bearing(
      V.add(
        Q.rotateVector(eyes[0].worldRotation, { x: 0, y: 0, z: 1 }),
        Q.rotateVector(eyes[1].worldRotation, { x: 0, y: 0, z: 1 }),
      ),
    );
    const world = Rigid.preparePoint(other.root);
    const local = Rigid.prepareLocalPoint(own.root);
    const seen: (readonly [number, number])[] = [];
    for (const feature of FEATURES) {
      const place = rigSite(rig, other.bones, feature);
      if (!place) return null;
      const [d, l] = bearing(V.subtract(local(world(place.position)), between));
      seen.push([d - down, l - left]);
    }
    return seen;
  };
}
