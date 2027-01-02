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
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rotation/quaternion/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import * as vector3 from "../vectors/vector3";
import type { IBentPart } from "./IBentPart";
import type { ICellCourse } from "./ICellCourse";
import { bendRate } from "./bendRate";
import { bendShare } from "./bendShare";
import { cellCourse } from "./cellCourse";
import { chordTurn } from "./chordTurn";
import { wrapAngles } from "./wrapAngles";

/**
 * Cut a slender part into links and put a hinge between each two of them.
 *
 * The angle of a hinge is the curvature at its place times the length that it stands for,
 * which is half of each link beside it. What lies before and beyond the bending length keeps
 * its form and stays with the first and the last link.
 */
export function bendModel(
  spec: IAutoMovieModelBend,
  shape: IAutoMovieModelShape,
  cells: readonly IModelForm[],
  division?: { readonly links?: number; readonly turnPerLink?: boolean },
  moments: boolean = true,
): IBentPart {
  const { id, start: begin = 0, longest, halvings, shortest, stop, sag, wrap, by } = spec;
  if (!cells.length) throw new RangeError("A bend requires at least one cell");
  const courses: readonly ICellCourse[] = cells.map((cell) =>
    cellCourse(cell, shape.type, moments),
  );
  const parallel: boolean =
    shape.type === "extrusion" && shape.course === undefined;
  const total: number = parallel
    ? courses[0]!.length
    : courses.reduce((sum, one) => sum + one.length, 0);
  if (
    parallel &&
    courses.some(
      (one) =>
        Math.abs(one.length - total) > weldDistance(total) ||
        Math.abs(one.from.z - courses[0]!.from.z) > weldDistance(total) ||
        Math.abs(one.to.z - courses[0]!.to.z) > weldDistance(total),
    )
  )
    throw new RangeError("Parallel extrusion cells must span the same depth");
  const length: number = spec.length ?? total - begin;
  if (!id || begin < 0 || length <= 0 || begin + length > total + weldDistance(total) || longest <= 0 ||
    halvings < 0 || halvings > 0xffffffff || !Number.isInteger(halvings))
    throw new RangeError("Invalid bending length or subdivision");
  if (
    [shortest, spec.turn, sag, stop, wrap].filter((measure) => measure !== undefined).length !==
    1
  )
    throw new RangeError("A bend states one of its shortest span, whole turn, sag, stop or wrap");
  if (stop && (!by || spec.held === "both"))
    throw new RangeError("A bend with a stop needs one held place and a driving coordinate");
  // As for sag, search up to one whole turn. Attachment to the moving link
  // becomes known only after placement, where the stop sets the final scale.
  const turn = stop ? 360 : spec.turn;
  if ((shortest !== undefined && (shortest <= 0 || shortest >= 1)) ||
    (turn !== undefined && turn <= 0) || (sag !== undefined && sag <= 0))
    throw new RangeError("Invalid bending shortening, turn or sag");
  if (wrap !== undefined && spec.form !== undefined)
    throw new RangeError("A wrap bend determines its own curvature form");
  if (wrap !== undefined && spec.held === "both")
    throw new RangeError("A wrap bend cannot hold both ends");
  if (by && !by.full)
    throw new RangeError("A coordinate bends a part the most at another value than 0");
  // The local axes of a strut are its own, with Y along it.
  const base: IAutoMovieQuaternion = shape.type === "strut"
    ? cells[0]!.frame.rotation
    : identity();
  const axis: IAutoMovieVector3 = vector3.normalize(rotateVector(base, spec.about));
  // Own bend axis norm can overflow binary64 on huge components.
  if (vector3.length(axis) <= 0 ||
    !courses.some(({ from, to }) => vector3.length(vector3.cross(axis, vector3.normalize(vector3.subtract(to, from)))) > weldDistance(1)))
    throw new RangeError("The bend axis must be independent of the bar");

  const fixed: number | undefined = division?.links ??
    (division?.turnPerLink ? Math.ceil(length / longest) : undefined);
  if (fixed !== undefined && (!Number.isInteger(fixed) || fixed < 2 || fixed > 0xffffffff))
    throw new RangeError("A divided bend needs at least two links within array capacity");
  if (division?.turnPerLink && (spec.turn === undefined || spec.form !== undefined))
    throw new RangeError("A turn per link needs an even bend with a stated turn");
  let count: number = fixed ?? 1;
  for (let i: number = 0; fixed === undefined && i < halvings && length / count > longest; ++i) {
    count *= 2;
    if (count > 0xffffffff)
      throw new RangeError("Bending links exceed array capacity");
  }
  const step: number = length / count;
  const forms: IModelForm[] = [];
  const spans: IBentPart.ISpan[] = [];
  /** What bends of each link, metres along the bending length, and the places where that begins and ends. */
  const links: { start: number; bends: number; from: IAutoMovieVector3; to: IAutoMovieVector3 }[] = [];
  if (parallel) {
    let totalVolume: number = 0;
    let cx: number = 0;
    let cy: number = 0;
    for (const cell of cells) {
      totalVolume += cell.volume;
      cx += cell.centroid.x * cell.volume;
      cy += cell.centroid.y * cell.volume;
    }
    if (totalVolume > 0) {
      cx /= totalVolume;
      cy /= totalVolume;
    } else {
      cx = courses[0]!.from.x;
      cy = courses[0]!.from.y;
    }
    const z0: number = courses[0]!.from.z;
    const z1: number = courses[0]!.to.z;
    const centerAt = (way: number): IAutoMovieVector3 => ({
      x: cx,
      y: cy,
      z: way === 0 ? z0 : way === total ? z1 : z0 + (z1 - z0) * (way / total),
    });
    const parts: number = Math.max(
      1,
      Math.ceil(length / step - weldDistance(length / step)),
    );
    const intervals: readonly IBendingInterval[] = bendingIntervals(
      begin,
      length,
      parts,
      wrap !== undefined,
      wrap !== undefined,
    );
    for (let i: number = 0; i < intervals.length; ++i) {
      const { near, next, width } = intervals[i]!;
      const cut: readonly [number, number] = [
        i === 0 ? 0 : near,
        i === intervals.length - 1 ? total : next,
      ];
      for (const course of courses) {
        forms.push(course.cut(cut[0], cut[1]));
        spans.push({ from: course.at(cut[0]), to: course.at(cut[1]), link: i });
      }
      links.push({
        start: near - begin,
        bends: width,
        from: centerAt(near),
        to: centerAt(next),
      });
    }
  } else {
    /** Where each cell begins, metres after the bending length does. */
    const courseRuns: {
      readonly course: ICellCourse;
      readonly start: number;
      readonly first: number;
      readonly bends: number;
      readonly parts: number;
    }[] = [];
    let start: number = -begin;
    for (const course of courses) {
      const first: number = Math.max(0, -start);
      const bends: number = Math.min(course.length, length - start) - first;
      const parts: number = bends > weldDistance(length)
        ? Math.max(1, Math.ceil(bends / step - weldDistance(length / step)))
        : 0;
      courseRuns.push({ course, start, first, bends, parts });
      start += course.length;
    }
    const firstBending: number = courseRuns.findIndex(({ parts }) => parts > 0);
    let lastBending: number = -1;
    for (let idx: number = courseRuns.length - 1; idx >= 0; --idx) {
      if (courseRuns[idx]!.parts > 0) {
        lastBending = idx;
        break;
      }
    }
    for (let idx: number = 0; idx < courseRuns.length; ++idx) {
      const { course, start: courseStart, first, bends, parts } = courseRuns[idx]!;
      if (parts === 0) {
        forms.push(course.cut(0, course.length));
        spans.push({
          from: course.from,
          to: course.to,
          link: Math.max(0, links.length - 1),
        });
        continue;
      }
      const intervals: readonly IBendingInterval[] = bendingIntervals(
        first,
        bends,
        parts,
        wrap !== undefined && idx === firstBending,
        wrap !== undefined && idx === lastBending,
      );
      for (let i: number = 0; i < intervals.length; ++i) {
        const { near, next, width } = intervals[i]!;
        const cut: readonly [number, number] = [
          i === 0 ? 0 : near,
          i === intervals.length - 1 ? course.length : next,
        ];
        forms.push(course.cut(...cut));
        spans.push({
          from: course.at(cut[0]),
          to: course.at(cut[1]),
          link: links.length,
        });
        links.push({
          start: courseStart + near,
          bends: width,
          from: course.at(near),
          to: course.at(next),
        });
      }
    }
  }
  const points: readonly IAutoMovieVector3[] = [
    links[0]!.from,
    ...links.map(({ to }) => to),
  ];
  const place: IAutoMovieModelBend["held"] = spec.held ?? "last";
  const held: number = heldLink(place);
  const both: boolean = spec.held === "both";
  // A driven turn has a known angle on both sides of its pin. Keep the
  // bisector still at a grip on that pin. Independent hinges retain their
  // own coordinates, and a wrap follows its specified contour.
  const split: boolean = by !== undefined && wrap === undefined &&
    typeof place === "number" && held > 0 &&
    Math.abs(links[held]!.start - place * length) <= weldDistance(length);

  let angles: readonly number[];
  if (wrap !== undefined) {
    angles = wrapAngles(wrap, links, length, held);
  } else {
    const share: (at: number) => number = bendShare(spec.form);
    /** The bend of the hinge before each link, 0 before the first one. */
    const weights: number[] = links.map((link, i) =>
      i === 0
        ? 0
        : share(link.start / length) * (links[i - 1]!.bends + link.bends) / 2,
    );
    // Turning angle is integrated curvature. Each pin stands for the length around it.
    const totalWeight: number =
      turn !== undefined
        ? weights.reduce((sum, weight) => sum + Math.abs(weight), 0)
        : 0;
    const rate: number = shortest !== undefined
      ? pinnedElasticaCurvature(preparePinnedElasticaParameter()(shortest), length) * (180 / Math.PI)
      : turn !== undefined
        ? totalWeight > 0
          ? turn / totalWeight
          : Infinity
        : bendRate(
            points,
            weights.map((weight) => 0 - weight),
            axis,
            both ? "both" : split ? { hinge: held } : held,
            sag!,
          );
    // Own curvature integration product can overflow binary64.
    if (links.length > 1 && (rate <= 0 || rate === Infinity))
      throw new RangeError("Unrepresentable hinge travel");
    angles = division?.turnPerLink
      ? weights.map((_, i) => i === 0 ? 0 : spec.turn! / count)
      : weights.map((weight) => weight * rate);
  }

  if (both && !by)
    throw new RangeError("A part held at both ends needs the coordinate that bends it");
  const hinges: IBentPart.IHinge[] = [];
  /** The hinge that moves each link, or none for the one that is held. */
  const owners: (string | null)[] = links.map(() => null);
  if (both) {
    const turns: readonly number[] = angles.map((angle) => 0 - angle);
    const rows: IBentPart.IRow[] = [];
    for (let k: number = -CHORD_ROWS; k <= CHORD_ROWS; ++k)
      rows.push({ leader: by!.full * k / CHORD_ROWS, follower: chordTurn(points, turns, axis, k / CHORD_ROWS) });
    hinges.push(hinge(0, null, rows));
    owners[0] = id + 0;
  } else if (split) {
    const right = hinge(held, null, driven(-angles[held]! / 2));
    hinges.push({ ...right, id: id + 0 });
    owners[held] = id + 0;
  }
  for (let i: number = held; i > 0; --i) {
    const turn: number = split && i === held ? angles[i]! / 2 : angles[i]!;
    hinges.push(hinge(i, i === held ? null : id + (i + 1), driven(turn)));
    owners[i - 1] = id + i;
  }
  for (let i: number = held + 1; i < links.length; ++i) {
    hinges.push(hinge(i, owners[i - 1]!, driven(0 - angles[i]!)));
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
    const slack: number = by && !wrap ? weldDistance(length) : 0;
    const next: number = links.findIndex(
      (link) => link.start > place * length + slack,
    );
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
    const { from, to } = links[index]!;
    const along: IAutoMovieVector3 = vector3.subtract(to, from);
    const frame: IAutoMovieTransform = vector3.length(vector3.cross(axis, vector3.normalize(along))) > weldDistance(1)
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

interface IBendingInterval {
  readonly near: number;
  readonly next: number;
  readonly width: number;
}

/**
 * Divide `[first, first + bends]` into link intervals `{ near, next, width }`.
 * Wrap bends split the seam link into half-length links at the start and end of the
 * bending course so closed contours meet cleanly without repeating the first link heading.
 * Exact per-link widths avoid 1-ULP subtraction drift across uniform divisions.
 */
function bendingIntervals(
  first: number,
  bends: number,
  parts: number,
  halfStart: boolean,
  halfEnd: boolean,
): readonly IBendingInterval[] {
  if (!halfStart && !halfEnd) {
    const width: number = bends / parts;
    const out: IBendingInterval[] = [];
    for (let i: number = 0; i < parts; ++i)
      out.push({
        near: first + (bends * i) / parts,
        next: first + (bends * (i + 1)) / parts,
        width,
      });
    return out;
  }
  const weights: number[] = [];
  if (halfStart) weights.push(0.5);
  const full: number = halfStart && halfEnd ? Math.max(0, parts - 1) : parts;
  for (let i: number = 0; i < full; ++i) weights.push(1);
  if (halfEnd) weights.push(0.5);
  const totalWeight: number = weights.reduce((sum, w) => sum + w, 0);
  const out: IBendingInterval[] = [];
  let acc: number = 0;
  for (let i: number = 0; i < weights.length; ++i) {
    const weight: number = weights[i]!;
    const near: number = first + (bends * acc) / totalWeight;
    acc += weight;
    const next: number =
      i === weights.length - 1
        ? first + bends
        : first + (bends * acc) / totalWeight;
    out.push({ near, next, width: (bends * weight) / totalWeight });
  }
  return out;
}

/** Rows on each side of rest that say how the held first end turns. The turn is a smooth function of the bend. */
const CHORD_ROWS: number = 8;
