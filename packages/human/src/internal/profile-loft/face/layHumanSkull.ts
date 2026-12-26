import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { frameHumanLimb } from "../limb/frameHumanLimb";

/**
 * Quarter ellipse of the back of the head from the opisthocranion down, as shares of the head's length.
 *
 * ESTIMATE: it leaves the skin of the small woman of `HUMAN_HEAD_FORM` by 5 mm at the nape point, where it
 * lies farther back, as the necks of the people here do.
 */
const OCCIPUT: { readonly high: number; readonly deep: number } = { high: 0.51, deep: 0.378 };
/** The ellipse runs level at its lowest point, so the back leaves it before this share of its height. */
const LEVEL: number = 0.999;
/**
 * Places of the person's neck: the hollow of the nape over its middle, half the way over which its lean is
 * read there, and one under the lowest section of the head.
 *
 * ESTIMATE: the necks of the adults here lie farthest ahead between 1.2 and 1.3.
 */
const NAPE: { readonly hollow: number; readonly lean: number; readonly foot: number } = { hollow: 1.25, lean: 0.05, foot: -0.25 };
/**
 * Least way from the bone back to the skin, as a share of the head's length: the spines of the vertebrae lie under it.
 *
 * ESTIMATE: only a neck that stands far ahead of its head comes so near.
 */
const COVER: number = 0.05;
/** Millimetres to which a place of the back is found. */
const EXACT: number = 1e-6;
/** How far the skin between the axes of a vault's section stands out of its ellipse. */
const SQUARE: number = 0.07;

/**
 * Lay the vault and the back of a head's form on one person.
 *
 * The vault is one ellipsoid of the head's own length and breadth, half of it over the line from
 * the glabella to the opisthocranion. Its middle sections lean with the skull, so each takes the
 * chord that its plane cuts from the ellipse of the median. The back below that line is one
 * line for every section: a quarter ellipse, one hollow, and the back of the person's own neck. The
 * sections lie close together there, so their depth follows no tape of the face before them.
 *
 * @param form Form whose last station lies below the vault and whose closing end spans it.
 * @param joints Joints of the form on the person, in millimetres: left, up and forward.
 * @param glabella Foremost point of the vault's ellipse.
 * @param top Height of the vertex.
 * @returns The form with the stations of the vault, whose skin the median sets, and the back of the person at a place of
 *   the form. The two differ only where the person's neck leaves no room behind the bones.
 */
export function layHumanSkull(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], glabella: AutoMovieVector3Tuple, top: number,
  head: { readonly length: number; readonly cephalicIndex: number; readonly circumference: number }, neck: IHumanNeck,
): { readonly laid: IHumanLimbForm; readonly back: (place: number) => AutoMovieVector3Tuple } {
  const frame: (place: number) => IHumanRigFrame = frameHumanLimb(joints, [0, 0, 1]);
  const [, up, ahead] = glabella;
  const vault: IOval = { up, ahead: ahead - head.length / 2, high: top - up, deep: head.length / 2 };
  const behindAt: (frame: IHumanRigFrame) => number = runBack(
    { up, ahead: ahead + (OCCIPUT.deep - 1) * head.length, high: OCCIPUT.high * head.length, deep: OCCIPUT.deep * head.length }, neck,
  );
  const { from, to }: IHumanLimbForm.IRound = form.reach.round![0]!;
  const side: number = head.length * head.cephalicIndex / 200;
  let deep: number = side;
  const over = (share: number): IHumanLimbForm.IStation => {
    const place: number = from + share * (to - from);
    const { middle, half }: IChord = cut(frame(place), vault);
    // The skin closes to a point at the last place, which keeps the depth of the section before it.
    if (share < 1) deep = half / Math.sqrt(1 - share * share);
    const radius: number = (side + deep) / 2;
    const behind: number = share > 0 ? middle - deep : behindAt(frame(place));
    return {
      place, girth: { headCircumference: 2 * Math.PI * radius / head.circumference }, ratio: deep / side, square: SQUARE, side: 0,
      front: middle / radius, behind: -behind / radius, median: { front: middle + deep, behind },
    };
  };
  return {
    laid: {
      ...form,
      stations: [
        ...form.stations.map((station) => ({ ...station, median: { behind: Math.min(-COVER * head.length, behindAt(frame(station.place))) } })),
        ...[0, 0.5, 1].map(over),
      ],
    },
    back: (place) => {
      const at: IHumanRigFrame = frame(place);
      return V.add(at.origin, V.scale(at.front, behindAt(at)));
    },
  };
}

/**
 * Run the back of the median from an ellipse down in one hollow into a person's neck.
 *
 * Between the ellipse and the nape the line is a parabola over the height, whose lean changes evenly. It leaves
 * the ellipse where it then meets the neck with the neck's own lean, so there is one such height for each
 * person and no step in the lean at either end.
 *
 * @returns How far ahead of its bone a section meets that line.
 */
function runBack(oval: IOval, neck: IHumanNeck): (frame: IHumanRigFrame) => number {
  const { up, ahead, high, deep }: IOval = oval;
  const { hollow, lean, foot }: typeof NAPE = NAPE;
  const [under, [, height, end], over] = [hollow - lean, hollow, hollow + lean].map((place) => neck.at(place, -90)) as
    [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const fall: number = up - height;
  /** Way ahead of the hindmost point for each way down from it. */
  const round = (down: number): number => deep * (1 - Math.sqrt(high * high - down * down) / high);
  const slope = (down: number): number => deep * down / (high * Math.sqrt(high * high - down * down));
  // Down from the hollow a nape leads back. Where it leads on ahead there is no hollow, and the line ends upright.
  const last: number = Math.min(0, (under[2] - over[2]) / (over[1] - under[1]));
  const wanted: number = end - (ahead - deep);
  const miss = (down: number): number => round(down) + (slope(down) + last) / 2 * (fall - down) - wanted;
  const most: number = Math.min(LEVEL * high, fall);
  const leave: number = miss(0) >= 0 ? 0 : miss(most) <= 0 ? most : AutoMovieGeometryMath.bracketedRoot(miss, 0, most, EXACT);
  const [start, span]: [number, number] = [round(leave), fall - leave];
  const rise: number = slope(leave) * span;
  /** The neck from below up to the hollow at 0, and from there up to the ellipse at 1. */
  const at = (share: number): AutoMovieVector3Tuple => {
    if (share <= 0) return neck.at(hollow + share * (hollow - foot), -90);
    const way: number = 1 - share;
    return [0, up - leave - way * span, ahead - deep + start + way * rise + way * way * (wanted - start - rise)];
  };
  return (frame) => {
    const { origin, along, front }: IHumanRigFrame = frame;
    const beyond = (share: number): number => {
      const [, y, z]: AutoMovieVector3Tuple = V.sub(at(share), origin);
      return along[1] * y + along[2] * z;
    };
    if (beyond(1) <= 0) {
      const { middle, half }: IChord = cut(frame, oval);
      return middle - half;
    }
    const share: number = beyond(-1) >= 0 ? -1 : AutoMovieGeometryMath.bracketedRoot(beyond, -1, 1, EXACT);
    const [, y, z]: AutoMovieVector3Tuple = V.sub(at(share), origin);
    return front[1] * y + front[2] * z;
  };
}

/** Ellipse of the median plane, its middle and its halves in millimetres. */
interface IOval {
  readonly up: number;
  readonly ahead: number;
  readonly high: number;
  readonly deep: number;
}

/** What a section's plane cuts from an ellipse: from the bone to the middle, and half of it. */
interface IChord {
  readonly middle: number;
  readonly half: number;
}

/** A plane beside the ellipse cuts nothing from it. Its half is 0 then. */
function cut({ origin, front }: IHumanRigFrame, { up, ahead, high, deep }: IOval): IChord {
  const [y, z]: [number, number] = [(origin[1] - up) / high, (origin[2] - ahead) / deep];
  const [rise, run]: [number, number] = [front[1] / high, front[2] / deep];
  const square: number = rise * rise + run * run;
  const middle: number = -(y * rise + z * run) / square;
  return { middle, half: Math.sqrt(Math.max(0, middle * middle - (y * y + z * z - 1) / square)) };
}
