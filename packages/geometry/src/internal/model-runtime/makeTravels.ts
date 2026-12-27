import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
  IAutoMovieTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICoursePath } from "./ICoursePath";
import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import { copyContactName } from "./copyContactName";
import { copyPartName } from "./copyPartName";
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
      if (!travels.step)
        throw new RangeError("The copies need a step of the coordinate that moves them");
      const { course } = spec;
      const copies: ReturnType<typeof modelCourse> = modelCourse(spec);
      const { count, path: way } = copies;
      const closed: boolean = copies.closed || !!travels.closed;
      const stationsOf: (copy: number) => readonly IStation[] = way
        ? alongPath(way, copies.step, (at) => copies.frameAt(at, layout.anchor))
        : placeToPlace(
            Array.from(
              { length: course.type === "places" ? course.places.length : count },
              (_, i) => copies.frame(i, layout.anchor),
            ),
            closed,
          );
      const base: IAutoMovieModelAnchor | undefined = course.type === "places"
        ? course.places[0]
        : spec.at;
      for (let k: number = 0; k < count; ++k) {
        const places = stationsOf(k).map(({ steps, frame }) => ({ leader: steps * travels.step, frame }));
        let still: number = places.findIndex(({ leader }) => leader === 0);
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

/** Where a copy comes after some steps from its place at rest, which is at 0. */
interface IStation {
  readonly steps: number;
  readonly frame: IAutoMovieTransform;
}

/** A copy goes along a path, from its own way to the end or once round. */
function alongPath(
  path: ICoursePath,
  spacing: number,
  frame: (way: number) => IAutoMovieTransform,
): (copy: number) => readonly IStation[] {
  const { length, closed } = path;
  const turning: ReadonlyMap<number, IAutoMovieTransform> = new Map(
    path.ways.map((way): [number, IAutoMovieTransform] => [way, frame(way)]),
  );
  // Two turning points nearer than this are one.
  const same: number = weldDistance(length);
  return (copy) => {
    const own: number = Math.min(length, copy * spacing);
    const rest: IAutoMovieTransform = frame(own);
    const rows: IStation[] = [{ steps: 0, frame: rest }];
    for (const [way, place] of turning) {
      // The end of a closed path is its start.
      if (closed && way === length) continue;
      const on: number = closed && way <= own + same ? way + length : way;
      if (Math.abs(on - own) > same && !(closed && on > own + length - same))
        rows.push({ steps: (on - own) / spacing, frame: place });
    }
    if (closed) rows.push({ steps: length / spacing, frame: rest });
    return rows.sort((a, b) => a.steps - b.steps);
  };
}

/** A copy goes straight from each place to the next one. */
function placeToPlace(
  places: readonly IAutoMovieTransform[],
  closed: boolean,
): (copy: number) => readonly IStation[] {
  const size: number = places.length;
  if (size < 2)
    throw new RangeError("Copies travel between two places at least");
  return (copy) => Array.from(
    { length: closed ? size + 1 : size },
    (_, j): IStation =>
      closed
        ? { steps: j, frame: places[(copy + j) % size]! }
        : { steps: j - copy, frame: places[j]! },
  );
}

/** What each copy holds beside its parts, stands in the frame of the copy and rides nothing else. */
function contacts(
  { joints = [], sites = [] }: IAutoMovieModelRepeat,
): readonly { readonly id: string }[] {
  return [...joints, ...sites].filter(
    ({ at, rides }) => at.part === null && rides === undefined,
  );
}
