import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_RADIUS } from "../scalp-hair/HUMAN_HAIR_RADIUS";
import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairPreparedSurface } from "../scalp-hair/IHumanHairPreparedSurface";
import type { IHumanHairRoots } from "../scalp-hair/IHumanHairRoots";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanPickedHairRoots } from "../scalp-hair/IHumanPickedHairRoots";
import { fillHumanHair } from "../scalp-hair/fillHumanHair";
import { gatherHumanHairRoots } from "../scalp-hair/gatherHumanHairRoots";
import { pickHumanHairRoots } from "../scalp-hair/pickHumanHairRoots";
import { HUMAN_HAIR_STANDING } from "./HUMAN_HAIR_STANDING";
import type { IHumanHairBody } from "./IHumanHairBody";
import type { IHumanHairGrowth } from "./IHumanHairGrowth";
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
  cranium: Pick<IHumanHairCranium, "centre" | "height" | "neck">,
  shell: IHumanHairShell,
  roots: IHumanHairRoots,
  vertices: number,
  length: number,
  helix: IHumanHairHelix | null,
  share: number,
  fibre: number = HUMAN_HAIR_RADIUS,
  preparedBody?: IHumanHairBody,
  ribbons?: IHumanHairPreparedSurface["ribbons"],
): IHumanHairStrands {
  const centre: AutoMovieVector3Tuple = cranium.centre;
  const body: IHumanHairBody = preparedBody ??
    prepareHumanHairBody(skin, centre, cranium.neck);
  const points: number = countHumanHairDesignPoints(design, length, helix);
  const full: boolean = design.locks.every((
    lock: IAutoMovieHumanHairLock,
  ): boolean =>
    lock.weight === 1 && lock.rope === null && lock.length * length >= SHEET && lock.hold < HUMAN_HAIR_STANDING);
  const winds: boolean = helix !== null && helix.pitch <= STRIP;
  const cap: number = full
    ? winds
      ? Math.min(vertices, COIL_VERTICES)
      : vertices
    : Math.min(vertices, RIBBON_VERTICES);
  const budget: number = Math.min(MAX_GUIDES, Math.floor(cap / (2 * points)));
  const grow = (
    picked: IHumanPickedHairRoots,
    prior?: IHumanHairStrands,
    retain?: (draw: IHumanHairGrowth) => void,
  ): IHumanHairStrands =>
    growHumanHairDesign(
      design,
      { centre, height: cranium.height },
      shell,
      body,
      picked,
      points,
      length,
      helix,
      fibre,
      prior,
      retain,
    );
  if (full)
    return fillHumanHair(
      roots,
      Math.min(Math.round(roots.count / Math.min(1, share)), budget),
      showHumanHairDesign(design, roots, centre),
      centre,
      Math.min(1, share),
      grow,
    );
  const count: number = Math.min(roots.count, budget);
  if (ribbons === undefined) return uniform();
  return ribbons(roots, count, design, points, length, helix, fibre, uniform);

  function uniform(retain?: (draw: IHumanHairGrowth) => void): IHumanHairStrands {
    const picked: IHumanPickedHairRoots = pickHumanHairRoots(roots, count);
    let neighbours: IHumanPickedHairRoots | undefined;
    return grow({
      ...picked,
      get others(): NonNullable<IHumanPickedHairRoots["others"]> {
        neighbours ??= gatherHumanHairRoots(roots, picked);
        return neighbours.others!;
      },
    }, undefined, retain);
  }
}

/** Shortest hair that lies over other hair as a sheet, metres. */
const SHEET: number = 0.03;

/** Shortest wave that a flat strip of hair can follow, metres. */
const STRIP: number = 0.06;

/** Most guides for one head, matching the source's cap of 20,000 hairs. */
const MAX_GUIDES: number = 20_000;

/**
 * ESTIMATE: vertex cap for short, standing and sparse ribbon-only cuts, keeping them in the
 * same triangle range as card-covered cuts while widening each strand to preserve coverage.
 */
const RIBBON_VERTICES: number = 360_000;

/**
 * ESTIMATE: vertex cap for full-head coiled and curly styles rendered directly as ribbons,
 * keeping enough guides for dense coverage on long curls while cutting triangle count nearly in half.
 */
const COIL_VERTICES: number = 560_000;
