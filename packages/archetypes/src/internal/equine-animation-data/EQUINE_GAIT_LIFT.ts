import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";

/**
 * How high a swinging hoof rises at the middle of its swing, fore and hind,
 * as a fraction of the height at the withers, at the walk and at the faster
 * gaits. At the trot, the peak hoof heights of eight horses trotting on level
 * ground, 13.8 cm fore and 10.8 cm hind (Brown, Stubbs, Kaiser, Lavagnino and
 * Clayton 2015, Equine Vet J 2015, abstract read at Europe PMC, PMID
 * 24593249), over their 142.3 cm at the withers (Clayton, Stubbs and
 * Lavagnino 2015, Equine Vet J 47:113, Materials and methods, the same
 * horses), so the model's horse of another height lifts in proportion: a
 * derivation. The canter and the gallop reuse the trot's, no measured value
 * having been found. The walk's 0.03 is a named estimate: no level-ground
 * walk hoof height was read (searched: the SLU forward-walk study, its
 * figures not reachable; the 2001 hindlimb walk kinematics, joint angles
 * only; the Kentucky walk-lameness hoof study, no heights in its abstract;
 * Animals 2025 15:2376 and Stutz et al. 2018, both refused).
 */
export const EQUINE_GAIT_LIFT: Readonly<AutoMovieArchetypeEquineGait.ILift> = {
  fore: [0.03, 0.138 / 1.423],
  hind: [0.03, 0.108 / 1.423],
};
