import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import { frameHumanLimb } from "../limb/frameHumanLimb";

/**
 * Quarter ellipse of the back of the head from the opisthocranion down, as shares of the head's length.
 *
 * ESTIMATE: it leaves the skin of the small woman of `HUMAN_HEAD_FORM` by 5 mm at the nape point, where it
 * lies farther back, as the necks of the people here do.
 */
const OCCIPUT: { readonly high: number; readonly deep: number } = { high: 0.51, deep: 0.378 };
/** How far the skin between the axes of a vault's section stands out of its ellipse. */
const SQUARE: number = 0.07;

/**
 * Lay the vault and the back of a head's form on one person.
 *
 * The vault is one ellipsoid of the head's own length and breadth, half of it over the line from
 * the glabella to the opisthocranion. Its middle sections lean with the skull, so each takes the
 * chord that its plane cuts from the ellipse of the median. The back below that line is one
 * quarter ellipse down to the nape. The sections lie close together there, so its depth follows
 * no tape of the face before it.
 *
 * @param form Form whose last station lies below the vault and whose closing end spans it.
 * @param joints Joints of the form on the person, in millimetres: left, up and forward.
 * @param glabella Foremost point of the vault's ellipse.
 * @param top Height of the vertex.
 * @returns The form with the stations of the vault, whose skin the median sets.
 */
export function layHumanSkull(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], glabella: AutoMovieVector3Tuple, top: number,
  head: { readonly length: number; readonly cephalicIndex: number; readonly circumference: number },
): IHumanLimbForm {
  const frame: (place: number) => IHumanRigFrame = frameHumanLimb(joints, [0, 0, 1]);
  const [, up, ahead] = glabella;
  const vault: IOval = { up, ahead: ahead - head.length / 2, high: top - up, deep: head.length / 2 };
  const back: IOval = { up, ahead: ahead + (OCCIPUT.deep - 1) * head.length, high: OCCIPUT.high * head.length, deep: OCCIPUT.deep * head.length };
  const behindAt = (place: number): number => {
    const { middle, half }: IChord = cut(frame(place), back);
    return middle - half;
  };
  const { from, to }: IHumanLimbForm.IRound = form.reach.round![0]!;
  const side: number = head.length * head.cephalicIndex / 200;
  let deep: number = side;
  const over = (share: number): IHumanLimbForm.IStation => {
    const place: number = from + share * (to - from);
    const { middle, half }: IChord = cut(frame(place), vault);
    // The skin closes to a point at the last place, which keeps the depth of the section before it.
    if (share < 1) deep = half / Math.sqrt(1 - share * share);
    const radius: number = (side + deep) / 2;
    const behind: number = share > 0 ? middle - deep : behindAt(place);
    return {
      place, girth: { headCircumference: 2 * Math.PI * radius / head.circumference }, ratio: deep / side, square: SQUARE, side: 0,
      front: middle / radius, behind: -behind / radius, median: { front: middle + deep, behind },
    };
  };
  return {
    ...form,
    stations: [
      ...form.stations.map((station) => station.place < HUMAN_HEAD_SITES.landmarks.nape.place ? station
        : { ...station, median: { behind: behindAt(station.place) } }),
      ...[0, 0.5, 1].map(over),
    ],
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
