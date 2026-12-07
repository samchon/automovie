/*
 * The upright alignment of a body's quiet stance, solved from the body's own
 * joints by forward kinematics, once per body.
 *
 * Clinical standing alignment puts the ear, the shoulder joint and the hip
 * joint on one vertical line, the plumb line of Kendall (Kendall, McCreary and
 * Provance, Muscles: Testing and Function), with the head level so the gaze is
 * horizontal, and the whole body inclines slightly forward at the ankles so the
 * centre of mass lies a few centimetres in front of the ankle joints (Winter
 * 1995, "Human balance and posture control during standing and walking", Gait &
 * Posture 3). A rig's rest column need not stand so: the polygon man's
 * shoulders rest behind its hips. The alignment therefore fits the plumb line:
 * equal spine and chest flexion (Brent's minimisation within ±15°) and neck
 * flexion (a bracketed root within a comfortable ±20°) that minimise the
 * squared horizontal distances of the shoulder joints' midpoint and the head
 * joint, the ear's proxy, from the hip joints' vertical, since a simplified
 * neck need not let all three stack exactly; head flexion that levels the
 * head's forward axis. The planted entry places the hip joints ahead of the
 * ankles by the early quiet-standing separation, scaled by hip height to
 * preserve the posture's proportions across rigs.
 */

/**
 * Hip midpoint ahead of the ankle midpoint, metres, at the planted entry. Di
 * Giulio and Baltzopoulos (2019) measured the centre of gravity 47 mm ahead
 * of the ankles and 2 mm ahead of the hips at 0.50–0.55 s after stopping.
 * Their corresponding settled separation at 7.55–7.60 s was 63 mm. The entry
 * key uses the earlier measurement. https://doi.org/10.3389/fphys.2019.00625
 */
export const STAND_UPRIGHT_EARLY_HIP_AHEAD: number = (47 - 2) / 1000;
