import type {
  IAutoMovieModelBend,
  IAutoMovieModelShape,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  pinnedElasticaCurvature,
  preparePinnedElasticaParameter,
} from "../elastic-curves/pinnedElastica";
import type { IModelForm } from "../model-form/IModelForm";
import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rotation/quaternion/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { cross, length as norm, normalize, subtract } from "../vectors/vector3";
import type { IBentPart } from "./IBentPart";
import type { ICellCourse } from "./ICellCourse";
import { bendShare } from "./bendShare";
import { cellCourse } from "./cellCourse";
import { chordTurn } from "./chordTurn";

/**
 * Cut a slender part into links and put a hinge between each two of them.
 *
 * The angle of a hinge is the curvature at its place times the length that it stands for,
 * which is half of each link beside it. What lies beyond the bending length keeps its form
 * and stays with the last link.
 */
export function bendModel(
  spec: IAutoMovieModelBend,
  shape: IAutoMovieModelShape,
  cells: readonly IModelForm[],
): IBentPart {
  const { id, length, longest, halvings, shortest, turn, by } = spec;
  const courses: readonly ICellCourse[] = cells.map((cell) =>
    cellCourse(cell, shape.type),
  );
  const total: number = courses.reduce((sum, one) => sum + one.length, 0);
  if (!id || length <= 0 || length > total * (1 + ROUNDING) || longest <= 0 ||
    halvings < 0 || halvings > 0xffffffff || !Number.isInteger(halvings))
    throw new RangeError("Invalid bending length or subdivision");
  if ((shortest === undefined) === (turn === undefined))
    throw new RangeError("A bend states either its shortest span or its whole turn");
  if ((shortest !== undefined && (shortest <= 0 || shortest >= 1)) || (turn !== undefined && turn <= 0))
    throw new RangeError("Invalid bending shortening or turn");
  if (by && !by.full)
    throw new RangeError("A coordinate bends a part the most at another value than 0");
  // The local axes of a strut are its own, with Y along it.
  const base: IAutoMovieQuaternion = shape.type === "strut"
    ? cells[0]!.frame.rotation
    : identity();
  const axis: IAutoMovieVector3 = normalize(rotateVector(base, spec.about));
  // Own bend axis norm can overflow binary64 on huge components.
  if (!(norm(axis) > 0) ||
    !courses.some(({ from, to }) => norm(cross(axis, normalize(subtract(to, from)))) > ROUNDING))
    throw new RangeError("The bend axis must be independent of the bar");

  let count: number = 1;
  for (let i: number = 0; i < halvings && length / count > longest; ++i) {
    count *= 2;
    if (count > 0xffffffff)
      throw new RangeError("Bending links exceed array capacity");
  }
  const step: number = length / count;
  const forms: IModelForm[] = [];
  const spans: IBentPart.ISpan[] = [];
  /** Where each link begins and how much of it bends, metres along the course. */
  const links: { start: number; bends: number; to: IAutoMovieVector3 }[] = [];
  let start: number = 0;
  for (const course of courses) {
    const bends: number = Math.min(course.length, length - start);
    const parts: number = bends > length * ROUNDING
      ? Math.max(1, Math.ceil(bends / step - ROUNDING))
      : 0;
    if (parts === 0) {
      forms.push(course.cut(0, course.length));
      spans.push({ from: course.from, to: course.to, link: links.length - 1 });
    }
    for (let i: number = 0; i < parts; ++i) {
      const near: number = bends * i / parts;
      const far: number = i === parts - 1
        ? course.length
        : bends * (i + 1) / parts;
      forms.push(course.cut(near, far));
      links.push({ start: start + near, bends: bends / parts, to: course.at(near + bends / parts) });
      spans.push({ from: course.at(near), to: course.at(far), link: links.length - 1 });
    }
    start += course.length;
  }

  const share: (at: number) => number = bendShare(spec.form);
  /** The bend of the hinge before each link, 0 before the first one. */
  const weights: number[] = links.map((link, i) =>
    i === 0 ? 0 : share(link.start / length) * (links[i - 1]!.bends + link.bends) / 2,
  );
  // Turning angle is integrated curvature. Each pin stands for the length around it.
  const rate: number = turn === undefined
    ? pinnedElasticaCurvature(preparePinnedElasticaParameter()(shortest!), length) * (180 / Math.PI)
    : turn / weights.reduce((sum, weight) => sum + Math.abs(weight), 0);
  // Own curvature integration product can overflow binary64.
  if (links.length > 1 && !(rate > 0 && rate < Infinity))
    throw new RangeError("Unrepresentable hinge travel");

  const held: number = heldLink(spec.held ?? "last");
  const both: boolean = spec.held === "both";
  if (both && !by)
    throw new RangeError("A part held at both ends needs the coordinate that bends it");
  const hinges: IBentPart.IHinge[] = [];
  /** The hinge that moves each link, or none for the one that is held. */
  const owners: (string | null)[] = links.map(() => null);
  if (both) {
    const turns: readonly number[] = weights.map((weight) => 0 - weight * rate);
    const points: readonly IAutoMovieVector3[] = [courses[0]!.from, ...links.map(({ to }) => to)];
    const rows: IBentPart.IRow[] = [];
    for (let k: number = -CHORD_ROWS; k <= CHORD_ROWS; ++k)
      rows.push({ leader: by!.full * k / CHORD_ROWS, follower: chordTurn(points, turns, axis, k / CHORD_ROWS) });
    hinges.push(hinge(0, null, rows));
    owners[0] = id + 0;
  }
  for (let i: number = held; i > 0; --i) {
    hinges.push(hinge(i, i === held ? null : id + (i + 1), driven(weights[i]! * rate)));
    owners[i - 1] = id + i;
  }
  for (let i: number = held + 1; i < links.length; ++i) {
    hinges.push(hinge(i, i > held + 1 || both ? id + (i - 1) : null, driven(0 - weights[i]! * rate)));
    owners[i] = id + i;
  }
  return {
    forms,
    spans,
    hinges,
    owners: spans.map(({ link }) => owners[link]!),
    ...(by && { by: by.coordinate }),
  };

  function heldLink(place: NonNullable<IAutoMovieModelBend["held"]>): number {
    if (place === "last") return links.length - 1;
    if (typeof place === "string") return 0;
    if (place < 0 || place > 1)
      throw new RangeError("A part is held within its bending length");
    const next: number = links.findIndex((link) => link.start > place * length);
    return next < 0 ? links.length - 1 : Math.max(0, next - 1);
  }

  function driven(travel: number): readonly IBentPart.IRow[] {
    const full: number = by?.full ?? 1;
    return [
      { leader: 0 - full, follower: 0 - travel },
      { leader: full, follower: travel },
    ];
  }

  function hinge(
    index: number,
    parent: string | null,
    rows: readonly IBentPart.IRow[],
  ): IBentPart.IHinge {
    const { from, to } = spans.find(({ link }) => link === index)!;
    const along: IAutoMovieVector3 = subtract(to, from);
    const frame: IAutoMovieTransform = norm(cross(axis, normalize(along))) > ROUNDING
      ? facing(from, axis, along)
      : facing(from, axis);
    return {
      id: id + index,
      parent,
      frame,
      travel: Math.max(...rows.map(({ follower }) => Math.abs(follower))),
      rows: [...rows].sort((a, b) => a.leader - b.leader),
    };
  }
}

/** Share of a length that adding up a course may lose, and below which two directions are one. */
const ROUNDING: number = 1e-9;

/** Rows on each side of rest that say how the held first end turns. The turn is a smooth function of the bend. */
const CHORD_ROWS: number = 8;
