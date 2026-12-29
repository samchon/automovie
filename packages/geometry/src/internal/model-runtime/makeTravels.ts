import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import { copyContactName } from "./copyContactName";
import { copyPartName } from "./copyPartName";
import { courseStations } from "./courseStations";
import { followPlaces } from "./followPlaces";
import { modelCourse } from "./modelCourse";

/**
 * Let the copies of a repeat run along their course by one coordinate.
 *
 * Along a path every copy reads the same turning points of the course from its own way on.
 * On any other course each goes through the places of the ones before it. One table for each
 * axis says where a copy is, so a chain costs a few coordinates for each link and no new kind
 * of joint.
 */
export function makeTravels(making: IJointMaking): void {
  const { input, layout, issues, owners, riders, add } = making;
  for (const [n, spec] of (input.repeats ?? []).entries()) {
    const { travels } = spec;
    if (!travels) continue;
    const path: IMadeJoint["path"] = [
      "repeats",
      input.indices?.repeats?.[n] ?? n,
      "travels",
    ];
    issues.attempt("model.assembly", path, () => {
      const { step } = travels;
      const metres = step === "distance";
      const pitch: number = typeof step === "number" ? step : metres ? 1 : 0;
      if (!pitch)
        throw new RangeError("The copies need a step of the coordinate that moves them");
      const { course } = spec;
      const copies: ReturnType<typeof modelCourse> =
        layout.courses?.get(n) ?? modelCourse(spec);
      const { count, path: way } = copies;
      const closed: boolean = copies.closed || !!travels.closed;
      const stationsOf = courseStations(way
        ? { path: way, closed, count, spacing: copies.step,
            copyFrame: (i) => copies.frame(i, layout.anchor), frame: (at) => copies.frameAt(at, layout.anchor) }
        : {
            places: Array.from(
              { length: course.type === "places" ? course.places.length : count },
              (_, i) => copies.frame(i, layout.anchor),
            ),
            closed,
            linear: copies.linear,
          }, metres);
      const base: IAutoMovieModelAnchor | undefined = course.type === "places"
        ? course.places[0]
        : spec.at;
      for (let k: number = 0; k < count; ++k) {
        const places = stationsOf(k).map(({ steps, frame }, i, stations) => {
          if (metres && i > 0 && steps <= stations[i - 1]!.steps)
            throw new RangeError("Distance travel needs distinct successive frame origins");
          const leader = steps * pitch;
          // A long course can overflow the driving coordinate even with a bounded pitch.
          if (Math.abs(leader) === Infinity)
            throw new RangeError("Travel exceeds the range of the driving coordinate");
          return { leader, frame };
        });
        let still: number = places.findIndex(({ leader }) => leader === 0);
        if (pitch < 0) {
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
