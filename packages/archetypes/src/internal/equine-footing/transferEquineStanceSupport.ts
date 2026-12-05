import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";

/**
 * The level shift carrying the proxy centre of mass `MARGIN` inside the
 * triangle of the other three hooves, or none when it is already there.
 * Parameter body: The prepared solver, for the rest centre of mass.
 * Parameter state: The stance before the release.
 * Parameter lifted: The hoof about to leave the floor.
 * Returns: The horizontal shift, metres.
 */
export function transferEquineStanceSupport<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  state: IEquineStanceRowsState,
  lifted: AutoMovieArchetypeQuadrupedBody.Limb,
): IAutoMovieVector3 {
  const centre: IAutoMovieVector3 = pointEquineBodyPose(
    state.trunk,
    body.centre,
  );
  const corners: IAutoMovieVector3[] =
    AutoMovieArchetypeQuadrupedBody.LIMBS.filter(
      (limb: AutoMovieArchetypeQuadrupedBody.Limb): boolean =>
        limb !== lifted,
    ).map(
      (limb: AutoMovieArchetypeQuadrupedBody.Limb): IAutoMovieVector3 =>
        state.anchors[limb],
    );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    corners.reduce(
      (sum: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(sum, p),
      { x: 0, y: 0, z: 0 },
    ),
    1 / 3,
  );
  let reach: number = 1;
  for (let k: number = 0; k < 3; k++) {
    const a: IAutoMovieVector3 = corners[k]!;
    const b: IAutoMovieVector3 = corners[(k + 1) % 3]!;
    function inward(p: IAutoMovieVector3): number {
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;
      const side: number =
        ex * (middle.z - a.z) - ez * (middle.x - a.x) >= 0 ? 1 : -1;
      return (
        (side * (ex * (p.z - a.z) - ez * (p.x - a.x))) / Math.hypot(ex, ez)
      );
    }
    const inside: number = inward(middle);
    const there: number = inward(centre);
    if (there < MARGIN)
      reach = Math.min(reach, (inside - MARGIN) / (inside - there));
  }
  reach = Math.max(0, reach);
  return {
    x: middle.x + (centre.x - middle.x) * reach - centre.x,
    y: 0,
    z: middle.z + (centre.z - middle.z) * reach - centre.z,
  };
}

/**
 * The proxy centre of mass's least distance inside the remaining supports
 * before a hoof leaves the floor, metres: authored.
 */
const MARGIN: number = 0.03;
