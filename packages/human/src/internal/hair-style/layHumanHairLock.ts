import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import { HUMAN_HAIR_WAYS } from "./HUMAN_HAIR_WAYS";
import type { IHumanHairBody } from "./IHumanHairBody";
import type { IHumanHairLead } from "./IHumanHairLead";
import { dropHumanHair } from "./dropHumanHair";

/**
 * Lay the middle line of one lock over the head and let its rest fall.
 *
 * The hair leaves the skin at its rise and levels off at the distance of its
 * way. Every step has one length, so the lock keeps its own. After its way it
 * goes straight on for the share that it holds, and then its weight takes it.
 *
 * @param lead What leads the lock.
 * @param start Root from the centre of the head, metres.
 * @param normal Unit outward skin normal there.
 * @param length Length to lay, metres.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param points Points of the line.
 * @returns The line, the length after which its way ended and the side of the
 *   body it goes down on.
 */
export function layHumanHairLock(
  lead: IHumanHairLead,
  start: ArrayLike<number>,
  normal: ArrayLike<number>,
  length: number,
  shell: IHumanHairShell,
  body: IHumanHairBody,
  points: number,
): { readonly path: Float64Array; readonly held: number; readonly side: number } {
  const { cos, exp, hypot, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const { ways, rise }: IHumanHairLead = lead;
  const path: Float64Array = new Float64Array(3 * points);
  for (let axis: number = 0; axis < 3; ++axis) path[axis] = start[axis]!;
  const step: number = length / (points - 1);
  const arcs: number[] = [0];
  let highest: number = LEAST;
  for (let k: number = 1; k < HUMAN_HAIR_WAYS; ++k) {
    arcs.push(arcs[k - 1]! + hypot(
      ways[4 * k]! - ways[4 * k - 4]!, ways[4 * k + 1]! - ways[4 * k - 3]!, ways[4 * k + 2]! - ways[4 * k - 2]!,
    ));
    highest = Math.max(highest, ways[4 * k - 1]!, ways[4 * k + 3]!);
  }
  const end: number = arcs[HUMAN_HAIR_WAYS - 1]!;
  const slope: number = sin(rise);
  const root: number = shell.radius(start[0]!, start[1]!, start[2]!);
  const base: number = hypot(start[0]!, start[1]!, start[2]!) - root;
  const heading: Float64Array = new Float64Array(3);
  let angle: number = 0;
  let segment: number = 1;
  let height: number = 0;
  let k: number = 1;
  if (end > 1e-3)
    for (; k < points; ++k) {
      const at: number = 3 * k;
      while (segment < HUMAN_HAIR_WAYS - 1 && arcs[segment]! < angle) ++segment;
      const read = (t: number, axis: number): number =>
        (1 - t) * ways[4 * segment - 4 + axis]! + t * ways[4 * segment + axis]!;
      const span: number = Math.max(1e-9, arcs[segment]! - arcs[segment - 1]!);
      const off: number = Math.max(
        LEAST,
        read(Math.min(1, (angle - arcs[segment - 1]!) / span), 3),
      );
      const next: number = off *
        (1 -
        exp(-k * step * slope / Math.min(highest, 1.6 * off)));
      const up: number = Math.min(
        0.985 * step,
        Math.max(-0.7 * step, next - height),
      );
      height += up;
      const far: number = (k === 1 ? root : shell.radius(path[at - 3]!, path[at - 2]!, path[at - 1]!)) + height;
      angle += Math.sqrt(step * step - up * up) / far;
      if (angle >= end) break;
      while (segment < HUMAN_HAIR_WAYS - 1 && arcs[segment]! < angle) ++segment;
      const t: number = (angle -
        arcs[segment -
        1]!) /
        Math.max(1e-9, arcs[segment]! - arcs[segment - 1]!);
      const [x, y, z]: number[] = [read(t, 0), read(t, 1), read(t, 2)];
      // The root stands on the skin and the shell a little off it.
      const reach: number = (shell.radius(x!, y!, z!) +
        height +
        base * exp(-k * step / 0.01)) /
        hypot(x!, y!, z!);
      heading[0] = x! * reach - path[at - 3]!;
      heading[1] = y! * reach - path[at - 2]!;
      heading[2] = z! * reach - path[at - 1]!;
      const size: number = hypot(heading[0], heading[1], heading[2]) || 1;
      for (let axis: number = 0; axis < 3; ++axis) {
        heading[axis]! /= size;
        path[at + axis] = path[at - 3 + axis]! + step * heading[axis]!;
      }
    }
  if (k === 1) {
    // Without a way the hair leans down the skin.
    const lean: number = cos(rise);
    const flat: number = Math.max(1e-6, hypot(normal[0]!, normal[2]!));
    heading[0] =
      slope * normal[0]! + lean * normal[1]! * normal[0]! / flat;
    heading[1] = slope * normal[1]! - lean * flat;
    heading[2] =
      slope * normal[2]! + lean * normal[1]! * normal[2]! / flat;
    for (let axis: number = 0; axis < 3; ++axis)
      path[3 +
      axis] = path[axis]! + step * heading[axis]!;
    k = 2;
  }
  const held: number = (k - 1) * step;
  // One step is shorter than a cell of the skin's table, and a bump in it would turn all the rest.
  const back: number = Math.min(k - 1, Math.floor(STRAIGHT / step));
  if (back > 1) {
    for (let axis: number = 0; axis < 3; ++axis)
      heading[axis] =
        path[3 * (k -
        1) +
        axis]! - path[3 * (k -
        1 -
        back) +
        axis]!;
    const size: number = hypot(heading[0]!, heading[1]!, heading[2]!) || 1;
    for (let axis: number = 0; axis < 3; ++axis) heading[axis]! /= size;
  }
  // Hair led over an ear does not stand out behind it, unless it holds itself.
  const flat: number = Math.max(
    1e-6,
    hypot(path[3 * k - 3]!, path[3 * k - 1]!),
  );
  const out: number = (heading[0]! * path[3 * k -
    3]! +
    heading[2]! * path[3 * k -
    1]!) /
    flat;
  if (heading[1]! < 0 && out > 0)
    for (const axis of [0, 2])
      heading[axis]! -=
      (1 -
      lead.hold) * out * path[3 * k - 3 +
      axis]! / flat;
  const side: number = k < points
    ? dropHumanHair(
        path,
        k,
        step,
        heading,
        shell,
        body,
        Math.max(LEAST, 0.5 * Math.min(height, THICK)),
        lead.turn,
        Math.ceil(lead.hold * (points - 1)),
      )
    : 0;
  return { path, held, side };
}

/** Thickest hair that a falling lock keeps under it, metres. */
const THICK: number = 0.016;

/** Last stretch of its way whose direction a lock keeps, about three cells of the skin's table, metres. */
const STRAIGHT: number = 0.01;

/** Least distance of a lock's middle off the skin, metres. */
const LEAST: number = 0.0018;
