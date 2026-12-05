/*
 * The walk of a frail older person, graded by `severity` from the ordinary walk
 * (0) to a shuffle (1): each feature is the ordinary walk's own value carried
 * linearly toward its frail end.
 *
 * - Speed: the Froude number at the shuffle's end is that of 0.6 m/s at the
 *   reference hip, the gait speed below which an older adult is frail
 *   (Studenski et al. 2011, JAMA 305:50).
 * - Step length: `STEP` of the ordinary step at the shuffle's end, the shortest
 *   step the walk admits; older adults shorten the step before they slow the
 *   cadence (Winter et al. 1990, Phys Ther 70:340).
 * - Toe clearance: the swing's lift falls to `LIFT` of the ordinary one, the low
 *   foot of a shuffle (Winter et al. 1990).
 * - Trunk flexion: the forward lean grows to `LEAN` degrees, the stooped trunk of
 *   advanced age (provisional, of the order kyphotic walkers show).
 * - Arm swing: falls to `ARMS` of the ordinary swing (provisional).
 * - Step width: widens to `WIDTH` hip heights, a wider base (provisional).
 * - Double support: the swing shortens to `SWING` step periods, so both feet
 *   stand `1 - SWING` of each step instead of a fifth; older adults lengthen
 *   their double support (Winter et al. 1990).
 * - Toe clearance: the least clearance of the swinging foot falls to `CLEARANCE`
 *   metres, the low end of older adults' (Begg et al. 2007).
 * - Turning in place: each step turns by the same share of a hip's usable twist
 *   as the step keeps of its length, so a frail half turn takes more, shorter
 *   steps (provisional: the shortened step carried to the turn).
 *
 * The values are provisional where marked.
 */
/**
 * The Froude number at a frail walk's slowest: 0.6 m/s on the reference hip
 * of 0.93 m (Studenski et al. 2011).
 */
export const HUMAN_FRAIL_WALK_FROUDE: number = (0.6 * 0.6) / (9.81 * 0.93);
