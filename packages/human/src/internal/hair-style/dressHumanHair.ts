import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_RADIUS } from "../scalp-hair/HUMAN_HAIR_RADIUS";
import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairRoots } from "../scalp-hair/IHumanHairRoots";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanPickedHairRoots } from "../scalp-hair/IHumanPickedHairRoots";
import { fillHumanHair } from "../scalp-hair/fillHumanHair";
import { gatherHumanHairRoots } from "../scalp-hair/gatherHumanHairRoots";
import { pickHumanHairRoots } from "../scalp-hair/pickHumanHairRoots";
import { HUMAN_HAIR_STANDING } from "./HUMAN_HAIR_STANDING";
import type { IHumanHairBody } from "./IHumanHairBody";
import { countHumanHairDesignPoints } from "./countHumanHairDesignPoints";
import { growHumanHairDesign } from "./growHumanHairDesign";
import { prepareHumanHairBody } from "./prepareHumanHairBody";
import { showHumanHairDesign } from "./showHumanHairDesign";

/**
 * Dress a head in a style given as data, within a budget of vertices.
 *
 * Free hair covers the scalp as a cut does. A thin, shaved or bound style shows
 * its scalp on purpose, so nothing fills it. Hair that stands shows its roots
 * evenly, and every follicle has the same chance to be drawn.
 *
 * @param design Style that can be grown.
 * @param skin Prepared skin of the figure.
 * @param cranium Head.
 * @param shell Skin of the head.
 * @param roots Follicles of the scalp.
 * @param vertices Most vertices of the hair, two for each point.
 * @param length Length that the style's shares refer to, straightened, metres.
 * @param helix Curl of the hair, null when straight.
 * @param share Density of the follicles over that of a full head.
 * @param fibre Half width of one hair, metres.
 */
export function dressHumanHair(
  design: IAutoMovieHumanHairDesign,
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh">,
  cranium: IHumanHairCranium,
  shell: IHumanHairShell,
  roots: IHumanHairRoots,
  vertices: number,
  length: number,
  helix: IHumanHairHelix | null,
  share: number,
  fibre: number = HUMAN_HAIR_RADIUS,
): IHumanHairStrands {
  const centre: AutoMovieVector3Tuple = cranium.centre;
  const body: IHumanHairBody = prepareHumanHairBody(skin, centre, cranium.neck);
  const points: number = countHumanHairDesignPoints(design, length, helix);
  const budget: number = Math.floor(vertices / (2 * points));
  const grow = (picked: IHumanPickedHairRoots): IHumanHairStrands =>
    growHumanHairDesign(design, { centre, height: cranium.height }, shell, body, picked, points, length, helix, fibre);
  const full: boolean = design.locks.every((lock: IAutoMovieHumanHairLock): boolean =>
    lock.weight === 1 && lock.rope === null && lock.length * length >= SHEET && lock.hold < HUMAN_HAIR_STANDING);
  return full
    ? fillHumanHair(roots, Math.min(Math.round(roots.count / Math.min(1, share)), budget), showHumanHairDesign(design, roots, centre), centre, Math.min(1, share), grow)
    : grow(gatherHumanHairRoots(roots, pickHumanHairRoots(roots, Math.min(roots.count, budget), (): number => 0)));
}

/** Shortest hair that lies over other hair as a sheet, metres. */
const SHEET: number = 0.03;
