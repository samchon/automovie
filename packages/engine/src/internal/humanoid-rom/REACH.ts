/*
 * The farthest a shoulder's arm points from the T-pose, degrees, which keeps
 * the rest direction's antipode (the arm pointing through the chest, where the
 * twist has no value) outside the range. Provisional, with a known defect: one
 * radius on every great circle is a generalisation the anatomy does not have.
 * The shoulder's directional limit is a measured cone that varies with the
 * plane of elevation (Engin and Chen 1986, J Biomech Eng 108:215), not reached;
 * the figure is horizontal adduction from 90 degrees of abduction, 130 in
 * Physiotutors' active range of motion norms (IDEA gives 140; Norkin and White
 * tabulate none), and applied elsewhere it clamps a hand wiping the mouth,
 * which reaches 131, and an elbow brought to the midline ahead of the chest
 * (half the shoulder breadth across: 135 degrees for an upper arm of 0.226 m on
 * a half breadth of 0.153 m). That figure is the clinical angle only on the
 * horizontal great circle: the test starts at the T-pose and turns the arm in
 * the horizontal plane, so its angle is this swing there and no other circle
 * has a stated norm. The arm planner's variables are the swing-twist chart this
 * radius scales, so the figure is not changed for one place: a wider one
 * changes every arm trajectory's chart.
 */
export const REACH: number = 130;
