import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IGripArrangement } from "./IGripArrangement";
import { transverseWrap } from "./transverseWrap";

const ORIGIN: Vector = V.create(0, 0, 0);
const X: Vector = V.create(1, 0, 0);
const Y: Vector = V.create(0, 1, 0);
const Z: Vector = V.create(0, 0, 1);
/** Halves of a turn about X and Z. Both face the palm at the handle with the fingers along it. */
const ALONG: readonly Rotation[] = [{ x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 0, z: 1, w: 0 }];
/** Both face the palm at the handle with the fingers across it. */
const ACROSS: readonly Rotation[] = [transverseWrap(1), transverseWrap(-1)];
/** Past half of a right angle, fingers that lie across a handle lie along it. */
const OBLIQUE: number = 45;

const turn = (axis: Vector, most: number): IBodyFreedom.IMotion =>
  ({ type: "turn", axis, point: ORIGIN, least: -most, most });

/**
 * List the ways in which a hand can close on a handle, from the grip and the
 * symmetry that the handle declares.
 *
 * A round handle takes the hand at any turn about its length and, held in the
 * fist, anywhere along it. Two equal faces take it on either. A handle with one
 * face keeps the palm on that face, where the hand may lie obliquely. A ball
 * takes it from every side.
 *
 * @param props.ball Whether the handle is a sphere about its own frame.
 * @param props.lengthwise Whether the handle may also lie along the fingers, as a screwdriver does.
 * @param props.depth How far under the palm's skin the grip socket lies, in metres.
 * @param props.slide How far the hand may be from the middle of the handle, in metres.
 */
export function gripArrangements(props: {
  readonly site: Pick<IAutoMovieAffordance, "kind" | "grip" | "symmetry" | "aperture"> | undefined;
  readonly ball: boolean;
  readonly lengthwise: boolean;
  readonly depth: number;
  readonly slide: number;
}): IGripArrangement[] {
  const { site, ball, lengthwise, depth, slide } = props;
  const facing = (rotation: Rotation, position: Vector = ORIGIN) => ({ position, rotation });
  if (ball) return [{ socket: facing(Q.identity()), motions: [turn(X, 180), turn(Y, 180), turn(Z, 180)] }];
  const symmetry = site?.kind === "handle" || site?.kind === "rein" ? site.symmetry : undefined;
  const grip = site?.kind === "rein" ? "precision" : site?.grip ?? "power";
  const slides: IBodyFreedom.IMotion[] = slide > 0 ? [{ type: "slide", axis: X, point: ORIGIN, least: -slide, most: slide }] : [];
  if (grip === "precision" || grip === "lateral") {
    // The socket is the index finger's pad and faces the thumb through the handle, whose axis lies half its thickness away.
    const thick: number = site?.kind === "handle" ? site.aperture ?? 0 : 0;
    const pad = (rotation: Rotation) => facing(rotation, Q.rotateVector(rotation, V.create(0, -thick / 2, 0)));
    if (symmetry === "round") return [Q.identity(), ALONG[1]!, ...ACROSS].map((rotation) => ({
      socket: pad(rotation), motions: [turn(X, 180)] }));
    if (symmetry === "half") return [Q.identity(), ALONG[0]!].map((rotation) => ({ socket: pad(rotation), motions: [] }));
    if (symmetry === "none" && grip === "precision") return [{ socket: pad(ALONG[0]!), motions: [turn(Y, 180)] }];
    return [{ socket: pad(Q.identity()), motions: [] }];
  } else if (symmetry && site?.aperture && (grip === "power" || grip === "hook" || grip === "two-hand")) {
    // The palm's skin lies on the handle.
    const position: Vector = V.create(0, site.aperture / 2 - depth, 0);
    const across = ACROSS.map((rotation) => facing(rotation, position));
    if (symmetry === "round") return [...across, ...lengthwise ? ALONG.map((rotation) => facing(rotation, position)) : []]
      .map((socket) => ({ socket, motions: [turn(X, 180), ...slides] }));
    if (symmetry === "none") return across.map((socket) => ({ socket, motions: [turn(Y, OBLIQUE)] }));
    return [...across, ...across.map((socket) => facing(Q.multiply(ALONG[0]!, socket.rotation), V.scale(position, -1)))]
      .map((socket) => ({ socket, motions: slides }));
  }
  return [{ socket: facing(Q.identity()), motions: [] }];
}
