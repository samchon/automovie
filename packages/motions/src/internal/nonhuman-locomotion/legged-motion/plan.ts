import type { IAutoMovieMotionLegged, IAutoMovieMotionLeggedFailure } from "@automovie/interface";
import { readLeggedTable } from "../leggedTable";
import { planFootfalls } from "./planFootfalls";

/**
 * Plan the footfalls of a legged entity along a trajectory.
 *
 * Each stride takes the gait a cue commands, or the one the speed calls for
 * at the table's change points (`IAutoMovieGaitTable.IChange`), holding its
 * gait within the table's hysteresis either side; its duration is its gait's
 * stride length at the speed, the table's rows scaled to the body's height by
 * dynamic similarity (Alexander and Jayes, "A dynamic similarity hypothesis
 * for the gaits of quadrupedal mammals", J Zool 201:135-152, 1983). Each foot
 * lands at its Hildebrand phase of the stride and stands for its duty factor
 * (Hildebrand, "Symmetrical gaits of horses", Science 150:701-708, 1965). A
 * leaded gait takes the cue's lead or the inside lead of the turn it is in or
 * comes to, changing on the middle of a straight between turns of opposite
 * sides, and a lead changes in one suspension with all four feet. Where the
 * trajectory backs, the stride takes the table's backward gait
 * (`IAutoMovieGaitTable.backward`), a horse's rein-back. A change of gait
 * passes over the strides `props.transition` gives. A departure from a stand
 * starts square, the first foot moving at the trajectory's start, and a halt ends
 * square, every foot in the air landing at the gait's slowest cadence. The
 * plan is a pure function of its inputs: the same props give the same plan,
 * and its clock reads the same at any second in any order.
 *
 * Tables with other pair names or counts use their authored phases directly.
 * Each pair can override the stance duration at each speed row. The first
 * scheduled lift sets the departure from a stand.
 *
 * A cue's change of gait takes effect at the cue's start, the stride in
 * progress lengthened or shortened by up to half a stride to end there, so a
 * group of animals of different sizes given the same cues changes gait at the
 * same second, as a ridden formation's horses change gait on the command;
 * without cues each animal changes at its own speed. A cue less than half a
 * stride after the plan's start takes effect at its first stride's end. Give
 * `props.seed` a stable value for an individual animal to draw its tempo
 * within the table's stride spread. The same share applies at every speed
 * across trajectories. Set `props.body.tempo` to choose the share explicitly. If
 * both are absent, the table's central cadence applies.
 *
 * @param props The table, body, trajectory, cues and transition strides.
 * @returns The plan, or the first defect: a timed or jerk-capped trajectory (no
 *   constant-acceleration speed profile), a trajectory leg driven in reverse by a
 *   table without a backward gait, a cue commanding another gait where the
 *   trajectory backs, a body height, hip height or tempo out of range, a mass
 *   missing for a mass change rule, a cue naming a gait the table lacks or a
 *   cue window that does not increase or overlaps the one before, a
 *   transition length that is not positive, a speed outside the stride's
 *   gait's rows (`trajectory.speed`, or the cue's gait), or a change of gait too
 *   quick for a foot to lift before it lands again (`transition`), an empty
 *   limb table, or an invalid explicitly stated stance duration.
 */
export function plan<Gait extends string, Effector extends string>(
  props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
):
  | IAutoMovieMotionLegged.ISuccess<Gait, Effector>
  | IAutoMovieMotionLeggedFailure {
  return planFootfalls(props, readLeggedTable(props));
}
