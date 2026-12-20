import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

/** Only participation in a solve can invalidate an otherwise kinematic prefix. */
export function coupledRelease(
  root: Context.IMember<Performance>,
  actors: ReadonlySet<string>,
  props: ReadonlySet<string>,
): boolean {
  const simulations = root.child("simulations");
  for (let index = 0; simulations; index++) {
    const window = simulations.child(index);
    if (!window) break;
    if (window.child("kind")?.value === "kinematic") continue;
    const subjects = window.child("subjects");
    if (!subjects) continue;
    for (const id of actors) if (subjects.child(id)) return true;
    for (const id of props) if (subjects.child(id)) return true;
  }
  const forces = root.child("forces");
  for (let index = 0; forces; index++) {
    const force = forces.child(index);
    if (!force) break;
    const subject = force.child("subject")!.value;
    if (actors.has(subject) || props.has(subject)) return true;
  }
  const groups = root.child("groupContacts");
  for (let index = 0; groups; index++) {
    const group = groups.child(index);
    if (!group) break;
    if (group.child("members")!.value.some((id) => actors.has(id))) return true;
  }
  return false;
}
