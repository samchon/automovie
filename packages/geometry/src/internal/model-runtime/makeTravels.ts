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
import { travelPlaces } from "./travelPlaces";

/**
 * Let the copies of a repeat run along their course by one coordinate.
 *
 * Along a path every copy reads the same turning points of the course from its own way on.
 * On any other course each goes through the places of the ones before it. One table for each
 * axis says where a copy is, so a chain costs a few coordinates for each link and no new kind
 * of joint. Of links with shared ends only the first one slides, and each other one is hinged
 * to the front pin of the one before it.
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
      if (!metres && (typeof step !== "number" || !step))
        throw new RangeError("The copies need a step of the coordinate that moves them");
      const { course } = spec;
      const copies: ReturnType<typeof modelCourse> =
        layout.courses?.get(n) ?? modelCourse(spec);
      const { count, path: way } = copies;
      const closed: boolean = copies.closed || !!travels.closed;
      const stationsOf = courseStations(way
        ? { path: way, closed, count, spacing: copies.step,
            origin: () => copies.frame(-1, layout.anchor),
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
      // Links with shared ends ride each other, so the pin between two of them never opens.
      let ahead: string | undefined;
      for (let k: number = 0; k < count; ++k) {
        const { places, still } = travelPlaces(stationsOf(k), step);
        const carrying: string | undefined = way?.chain && ahead;
        const joints: readonly IMadeJoint[] = followPlaces(
          {
            id: travels.id + copies.suffix(k),
            parent: () => carrying ?? making.carrier(base),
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
        // A link that keeps its angle to the one before it needs no joint of its own.
        const last: string | undefined = joints.at(-1)?.id ?? carrying;
        if (last === undefined || (joints.length > 0 && !add(joints, path))) continue;
        ahead = last;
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
