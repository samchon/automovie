import type { IAutoMovieModelBend } from "@automovie/interface";

import { axis } from "../rigid-transforms/transform/axis";
import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import { firstPlaneContact } from "./firstPlaneContact";

/**
 * Measure a driven bend after the model knows what each link carries, before
 * publishing its hinge ranges and tables. All hinge turns are proportional
 * to the same share, including the two halves of a hinge held at its pin.
 */
export function limitBend(
  bend: IAutoMovieModelBend,
  { layout, issues, carrier }: IJointMaking,
  made: Map<string, IMadeJoint>,
  parent: (id: string) => string | null | undefined,
): void {
  const { point, plane } = bend.stop!;
  const { hinges } = layout.placed.get(bend.part)!.bend!;
  const path = [...layout.path(bend), "stop"];
  const share = issues.attempt("model.bend", path, () => {
    const tip = layout.anchor(point).translation;
    const wall = layout.anchor(plane);
    const own = new Set(hinges.map(({ id }) => id));
    const seen = new Set<string>();
    const steps = [];
    for (let id: string | null | undefined = carrier(point); id !== null && id !== undefined; id = parent(id)) {
      if (seen.has(id)) throw new RangeError("A bend stop has a cyclic attachment");
      seen.add(id);
      if (!own.has(id)) continue;
      const { frame, follows } = made.get(id)!;
      // Rows are sorted by coordinate, even when full bend is negative.
      const rate = follows!.rows[bend.by!.full > 0 ? 1 : 0]!.follower;
      if (rate !== 0) steps.push({
        id, origin: frame.translation, direction: axis(frame, "y"),
        turns: true, home: 0, start: 0, rate,
      });
    }
    if (!steps.length) throw new RangeError("The bend must move the point of its stop");
    const hit = firstPlaneContact(tip, wall, steps, 1);
    if (hit === null) throw new RangeError("The bending point misses the plane within one whole turn");
    return hit;
  }) ?? 0;
  // A failed measurement leaves the links at rest, never at the search bound.
  for (const { id, travel } of hinges) {
    const joint = made.get(id)!;
    const follows = joint.follows!;
    const limit = travel * share;
    made.set(id, {
      ...joint,
      range: [0 - limit, limit],
      follows: {
        by: follows.by,
        rows: follows.rows.map(({ leader, follower }) => ({ leader, follower: follower * share })),
      },
    });
  }
}
