import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";
import type { IPhysicalSettlingCollider } from "./IPhysicalSettlingCollider";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import { preparePhysicalSettledRouse } from "./preparePhysicalSettledRouse";
import { preparePhysicalSettlingBoxes } from "./preparePhysicalSettlingBoxes";
import { preparePhysicalSettlingOverlaps } from "./preparePhysicalSettlingOverlaps";

/**
 * Prepare the waking once a substep has predicted every pose and before it
 * detects contacts there (`AutoMovieEngineXpbdWorld.step`), wake each settled body that an
 * unsettled body's collider bounds reach, a woken body reaching the settled
 * bodies its bounds reach in turn, as Godot wakes a sleeping island whole.
 * The test reads the predicted poses the detection reads, so a body that
 * closes on a settled one within this substep never meets it kinematic;
 * read at the substep's start, a body moving faster than its gap per
 * substep would strike an immovable wall. The woken body resumes from its
 * held pose at rest and stays there this substep, as prediction has passed.
 *
 * The bounds are the step's own table of predicted bounds by creation
 * index, which detection reads too, so this reads none itself; the step
 * reads a woken body's rows again after the walk.
 */
export function preparePhysicalSettledReach(
  context: IPhysicalSettlingContext,
): (boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[]) => void {
  const { bound, membership }: IPhysicalSettlingContext = context;
  const { entries } = preparePhysicalSettlingBoxes(context);
  const overlaps: (scene: readonly IPhysicalSettlingBox[]) => [number, number][] =
    preparePhysicalSettlingOverlaps();
  const rouses: (() => void)[] = context.input.bodies.map(
    (_: IAutoMoviePhysicalSimulationInput.IBody, at: number): (() => void) =>
      preparePhysicalSettledRouse(bound, membership, at),
  );
  return (boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[]): void => {
    if (membership.size === 0) return;
    const scene: IPhysicalSettlingBox[] = entries.map(
      ({ owner, index }: IPhysicalSettlingCollider): IPhysicalSettlingBox => ({
        owner,
        box: boxes[index]!,
      }),
    );
    // Walk each reachable sleeping island once, as in Godot's _populate_island.
    // The graph uses the original predicted overlaps. Rousing waits until the
    // walk ends so it cannot change the geometry used for connectivity.
    // https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/godot_physics_3d/godot_step_3d.cpp#L44-L85
    const neighbors: (Set<number> | undefined)[] = [];
    const woken: Set<number> = new Set();
    for (const [i, j] of overlaps(scene)) {
      const a: number = scene[i]!.owner;
      const b: number = scene[j]!.owner;
      if (a === b) continue;
      const asleepA: boolean = bound.settled[a] !== undefined;
      const asleepB: boolean = bound.settled[b] !== undefined;
      if (asleepA && asleepB) {
        (neighbors[a] ??= new Set()).add(b);
        (neighbors[b] ??= new Set()).add(a);
      } else if (asleepA) woken.add(a);
      else if (asleepB) woken.add(b);
    }
    for (const at of woken) {
      const sleeping: Set<number> | undefined = neighbors[at];
      if (sleeping !== undefined)
        for (const peer of sleeping) woken.add(peer);
    }
    for (let at: number = 0; at < rouses.length; at++)
      if (woken.has(at)) rouses[at]!();
  };
}
