/*
 * The pelvis turning in the sagittal plane at the lumbosacral joint, carrying
 * both hip joints fore and aft so the hind limbs follow a planted hoof's reach,
 * as the shoulder blade does for a fore (`QuadrupedScapula`).
 *
 * The pelvis is the rig's hindquarters bar, from which both femurs hang; its
 * origin, where it joins the trunk, stands for the lumbosacral joint, so the
 * lever from the joint to each hip is the rig's own (no measured
 * lumbosacral-to-hip distance was found; the identification is provisional). At
 * rest the pelvis is unturned, so every rest pose stays as it was. Both hips
 * turn together, so the two hinds bound the root jointly: the highest root at
 * which one turn within half the pelvis's range either way lets both reach
 * (`high`), and at the chosen root the turn nearest rest that does (`turn`).
 */
/**
 * The bone that turns: the hindquarters bar, the femurs' parent.
 */
export const QUADRUPED_PELVIS_BONE = "hindquarters" as const;
