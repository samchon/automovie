import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";

import { EQUINE_CAMP_OUT_ROOM } from "./EQUINE_CAMP_OUT_ROOM";

/**
 * The least pitch about the shoulders, degrees, that keeps one hind's hip
 * within its halt distance of its stepped-back ankle, less
 * `EQUINE_CAMP_OUT_ROOM`; zero when it already is.
 *
 * In the heading's sagittal plane the hip turns on a circle of radius ρ about
 * the shoulders, and the ankle lies at distance q from them; the in-plane
 * hip-to-ankle distance r follows the law of cosines, r² = ρ² + q² − 2ρq cos
 * φ, so the wanted r gives the wanted angle φ between them in closed form.
 * @param body The prepared solver.
 * @param start The state the stance starts from.
 * @param limb The hind that steps back.
 * @param offset The step back, metres in the world.
 * @param shoulders The pitch's pivot, in the world.
 * @param heading The stance's heading.
 * @returns The pitch, degrees, never negative.
 */
export function loweringEquineCampOut<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  offset: IAutoMovieVector3,
  shoulders: IAutoMovieVector3,
  heading: IAutoMovieQuaternion,
): number {
  const chain: readonly IAutoMovieVector3[] = body.chains[limb];
  const terminal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    chain[4]!,
    chain[3]!,
  );
  const hip: IAutoMovieVector3 = pointEquineBodyPose(start.trunk, chain[0]!);
  const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    start.anchors[limb],
    terminal,
  );
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heading);
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, shoulders),
    );
  }
  const h: IAutoMovieVector3 = local(hip);
  const a: IAutoMovieVector3 = local(
    AutoMovieEngineVector3.add(ankle, offset),
  );
  const wanted: number =
    AutoMovieEngineVector3.distance(hip, ankle) - EQUINE_CAMP_OUT_ROOM;
  const across: number = h.x - a.x;
  const r: number = Math.sqrt(Math.max(0, wanted * wanted - across * across));
  const rho: number = Math.hypot(h.y, h.z);
  const q: number = Math.hypot(a.y, a.z);
  function angle(y: number, z: number): number {
    const raw: number = Math.atan2(y, z);
    return raw < 0 ? raw + 2 * Math.PI : raw;
  }
  const cosine: number = (rho * rho + q * q - r * r) / (2 * rho * q);
  const phi: number = Math.acos(Math.max(-1, Math.min(1, cosine)));
  const needed: number = angle(a.y, a.z) - angle(h.y, h.z) - phi;
  return Math.max(0, (needed * 180) / Math.PI);
}
