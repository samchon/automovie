import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairRoots } from "../scalp-hair/IHumanHairRoots";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanPickedHairRoots } from "../scalp-hair/IHumanPickedHairRoots";
import { fillHumanHair } from "../scalp-hair/fillHumanHair";
import { pickHumanHairRoots } from "../scalp-hair/pickHumanHairRoots";
import { spreadHumanHairUndercoat } from "../scalp-hair/spreadHumanHairUndercoat";
import type { IHumanHairBody } from "./IHumanHairBody";
import { countHumanHairDesignPoints } from "./countHumanHairDesignPoints";
import { growHumanHairDesign } from "./growHumanHairDesign";
import { prepareHumanHairBody } from "./prepareHumanHairBody";

/**
 * Dress a head in a style given as data, within a budget of vertices.
 *
 * Free hair covers the scalp as a cut does. A thin, shaved or bound style shows
 * its scalp on purpose, so nothing fills it.
 *
 * @param design Style that can be grown.
 * @param skin Prepared skin of the figure.
 * @param cranium Head.
 * @param shell Skin of the head.
 * @param roots Follicles of the scalp.
 * @param shown Share of a follicle's place that shows, from zero to one.
 * @param vertices Most vertices of the hair, two for each point.
 * @param length Length that the style's shares refer to, straightened, metres.
 * @param helix Curl of the hair, null when straight.
 */
export function dressHumanHair(
  design: IAutoMovieHumanHairDesign,
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh">,
  cranium: IHumanHairCranium,
  shell: IHumanHairShell,
  roots: IHumanHairRoots,
  shown: (root: number) => number,
  vertices: number,
  length: number,
  helix: IHumanHairHelix | null,
): IHumanHairStrands {
  const centre: AutoMovieVector3Tuple = cranium.centre;
  const body: IHumanHairBody = prepareHumanHairBody(skin, centre, cranium.neck);
  const points: number = countHumanHairDesignPoints(design, length, helix);
  const count: number = Math.min(roots.count, Math.floor(vertices / (2 * points)));
  const grow = (picked: IHumanPickedHairRoots): IHumanHairStrands =>
    growHumanHairDesign(design, { centre, height: cranium.height }, shell, body, picked, roots.count, points, length, helix);
  const full: boolean = design.locks.every((lock: IAutoMovieHumanHairLock): boolean =>
    lock.weight === 1 && lock.rope === null && lock.length * length >= SHEET);
  if (!full) return grow(pickHumanHairRoots(roots, count, shown));
  const sheet: IHumanHairStrands = fillHumanHair(roots, count, shown, centre, grow);
  return design.ties.length === 0 ? spreadHumanHairUndercoat(sheet, shell, centre) : sheet;
}

/** Shortest hair that lies over other hair as a sheet, metres. */
const SHEET: number = 0.03;
