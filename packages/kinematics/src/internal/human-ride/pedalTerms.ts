import { AutoMovieGeometryHumanoidRomOperations as Rom } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite as Site, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyTerms } from "../body-solve/IBodyTerms";
import type { IRig } from "../performance/retainedRigs";

/**
 * What a foot on a pedal, a peg or a stirrup leaves open: how high its heel
 * stands over the point that bears.
 *
 * The identifier names the place and not the action, so a rider who keeps a foot
 * there through a cut keeps its pitch as well. The range is the ankle's own.
 */
export function pedalTerms(
  rig: IRig,
  performer: string,
  side: AutoMovieHumanSide,
  target: Site,
  point: Vector,
): (share: number) => IBodyTerms {
  const bone = `${side}Foot` as const;
  const range = (rig.skeleton?.bones.find((item) => item.bone === bone)?.constraint ?? Rom.DEFAULT_HUMANOID_ROM[bone])?.flexion;
  const id: string = `${performer}/${bone}/${target.entity}/${target.site}/pitch`;
  // Dorsiflexion is positive, and a positive turn about the foot's lateral axis raises the heel.
  const motions = range ? [{ type: "turn" as const, axis: { x: 1, y: 0, z: 0 }, point, least: -range.max, most: -range.min }] : [];
  return (share) => ({ free: motions.length ? [{ id, share, motions }] : [], span: null, on: null });
}
