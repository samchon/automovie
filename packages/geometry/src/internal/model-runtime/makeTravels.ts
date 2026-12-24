import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import { copyContactName } from "./copyContactName";
import { copyPartName } from "./copyPartName";
import { followPlaces } from "./followPlaces";
import { modelCourse } from "./modelCourse";

/**
 * Let the copies of a repeat run along their course by one coordinate.
 *
 * Each copy goes through the places of the ones before it. One table for each axis says
 * where it is, so a chain costs a few coordinates for each link and no new kind of joint.
 */
export function makeTravels(making: IJointMaking): void {
  const { input, layout, issues, owners, riders, add } = making;
  for (const [n, spec] of (input.repeats ?? []).entries()) {
    const { travels } = spec;
    if (!travels) continue;
    const path: IMadeJoint["path"] = ["repeats", input.indices?.repeats?.[n] ?? n, "travels"];
    issues.attempt("model.assembly", path, () => {
      if (!travels.step)
        throw new RangeError("The copies need a step of the coordinate that moves them");
      const { course } = spec;
      const copies: ReturnType<typeof modelCourse> = modelCourse(spec);
      const { count } = copies;
      const closed: boolean = copies.closed || !!travels.closed;
      const stations: readonly IAutoMovieTransform[] = Array.from(
        { length: course.type === "places" ? course.places.length : count },
        (_, i) => copies.frame(i, layout.anchor),
      );
      const size: number = stations.length;
      if (size < 2)
        throw new RangeError("Copies travel between two places at least");
      // The last step of an oval is shorter than the others where they do not divide the lap.
      const lap: number = course.type === "oval"
        ? course.lap / Number(spec.spacing)
        : size;
      const base: IAutoMovieModelAnchor | undefined = course.type === "places"
        ? course.places[0]
        : spec.at;
      for (let k: number = 0; k < count; ++k) {
        const places = Array.from({ length: closed ? size + 1 : size }, (_, j) => {
          const at: number = closed ? k + j : j;
          const way: number = at < size ? at : lap + at - size;
          return { leader: (way - k) * travels.step, frame: stations[at % size]! };
        });
        let still: number = closed ? 0 : k;
        if (travels.step < 0) {
          places.reverse();
          still = places.length - 1 - still;
        }
        const joints: readonly IMadeJoint[] = followPlaces(
          {
            id: travels.id + copies.suffix(k),
            parent: () => making.carrier(base),
            by: travels.by,
            ...(closed && { repeats: true }),
            path,
          },
          places,
          still,
          (reason) => {
            if (k === 0)
              issues.tell("model.assembly", "unsupported", path, reason, travels.id);
          },
        );
        const last: string | undefined = joints.at(-1)?.id;
        if (last === undefined || !add(joints, path)) continue;
        for (const [i, name] of (spec.parts ?? []).entries()) {
          const id: string = copyPartName(spec, copies, name, k);
          if (!layout.placed.has(id)) continue;
          if (owners.has(id))
            issues.tell("model.assembly", "conflict", [...path.slice(0, -1), "parts", i],
              `${id} is carried by a joint already, so it does not run along the course.`, id);
          else owners.set(id, last);
        }
        for (const { id } of contacts(spec))
          riders.set(copyContactName(spec, copies, id, k), last);
      }
    });
  }
}

/** What each copy holds beside its parts, stands in the frame of the copy and rides nothing else. */
function contacts(
  { joints = [], sites = [] }: IAutoMovieModelRepeat,
): readonly { readonly id: string }[] {
  return [...joints, ...sites].filter(
    ({ at, rides }) => at.part === null && rides === undefined,
  );
}
