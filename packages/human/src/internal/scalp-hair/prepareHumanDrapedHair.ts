import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import { HUMAN_HAIR_FLOWS } from "./HUMAN_HAIR_FLOWS";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairFlow } from "./IHumanHairFlow";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpSite } from "./IHumanScalpSite";
import { combHumanHair } from "./combHumanHair";
import { curlHumanHair } from "./curlHumanHair";
import { cutHumanHair } from "./cutHumanHair";
import { phaseHumanHairLock } from "./phaseHumanHairLock";
import { prepareHumanBobComb } from "./prepareHumanBobComb";
import { prepareHumanHairCards } from "./prepareHumanHairCards";
import { roundHumanHairTurns } from "./roundHumanHairTurns";
import { shareHumanHairLength } from "./shareHumanHairLength";
import { visitHumanScalpSites } from "./visitHumanScalpSites";

/**
 * Comb one cut over the head.
 *
 * A crop keeps the authored length everywhere and a short cut tapers it toward
 * the sides and the back, measured along the hair and straightening its curl. A
 * bob instead ends every guide at one level, the authored length below the
 * vertex, so its guides are as long as their way to that level.
 *
 * Every guide ends above the neck's base joint. A longer one would lie on
 * shoulders that move apart from the head, which this cut cannot follow.
 *
 * @param surface Skin sampled once per root.
 * @param cranium Head the guides stay outside.
 * @param hair Cut with a curl class that has a helix.
 * @param layout Number of roots, azimuth cells, hairline and card width.
 * @throws {RangeError} When the cut reaches the shoulders, or when a bob's
 *   level leaves roots uncut or cannot be reached.
 */
export function prepareHumanDrapedHair(
  surface: IHumanScalpSurface,
  cranium: IHumanHairCranium,
  hair: Pick<IAutoMovieHumanScalpHair, "curl" | "length" | "style">,
  layout: {
    readonly count: number;
    readonly sectors: number;
    readonly width: number;
    readonly boundary: (azimuth: number) => number;
  },
): IHumanScalpHair {
  const helix: IHumanHairHelix | null | undefined = HUMAN_HAIR_HELICES[hair.curl];
  if (helix === undefined)
    throw new RangeError(`hair.curl ${hair.curl} has no helix.`);
  const metres: number = hair.length / 1000;
  const hem: number | null = hair.style === "bob"
    ? cranium.centre[1] + cranium.height - metres
    : null;
  const shoulders: string = `hair.length ${hair.length} mm reaches the shoulders.`;
  if (hem !== null && hem < cranium.neck) throw new RangeError(shoulders);

  const generation: object = surface.generation;
  const roots: IRoot[] = [];
  visitHumanScalpSites(
    surface,
    layout.count,
    layout.sectors,
    layout.boundary,
    (site: IHumanScalpSite): void => {
      const { position, normal }: IHumanScalpSite["sample"] = site.sample;
      roots.push({
        position: [...position],
        normal: [...normal],
        phase: phaseHumanHairLock(site.azimuth, site.polar),
      });
    },
  );
  if (surface.generation !== generation)
    throw new Error("Stale scalp generation.");

  // A helix spends only this share of its arc along its axis.
  const slack: number = helix === null
    ? 1
    : helix.pitch / Math.hypot(helix.pitch, 2 * Math.PI * helix.radius);
  function count(axis: number): number {
    return helix === null || helix === undefined
      ? STEPS
      : Math.max(STEPS, Math.ceil(CHORDS * axis / helix.pitch));
  }
  const points: number[] = [];
  const starts: number[] = [0];
  function lay(guide: readonly number[]): void {
    const neck: number = cranium.neck;
    for (let k: number = 1; k < guide.length; k += 3)
      if (guide[k]! < neck) throw new RangeError(shoulders);
    for (let k: number = 0; k < guide.length; ++k) points.push(guide[k]!);
    starts.push(points.length / 3);
  }
  if (hem !== null) {
    const rootPositions: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(roots.length);
    for (let i: number = 0; i < roots.length; ++i) {
      const pos: AutoMovieVector3Tuple = roots[i]!.position;
      if (pos[1] <= hem)
        throw new RangeError(`hair.length ${hair.length} mm cuts the bob above part of its hairline.`);
      rootPositions[i] = pos;
    }
    const bob: ReturnType<typeof prepareHumanBobComb> = prepareHumanBobComb(
      cranium,
      rootPositions,
      hem,
    );
    for (let i: number = 0; i < roots.length; ++i) {
      const root: IRoot = roots[i]!;
      const combed: number[] | null = bob.comb(
        root.position,
        root.normal,
        count(bob.length(root.position)),
      );
      if (combed === null)
        throw new RangeError(`hair.length ${hair.length} mm is a level the bob cannot hang to.`);
      const guide: number[] = helix === null
        ? combed
        : curlHumanHair(cranium, combed, helix, root.phase, extent(combed));
      roundHumanHairTurns(cranium, guide);
      lay(guide);
    }
  } else {
    const flow: IHumanHairFlow = HUMAN_HAIR_FLOWS[
      hair.style === "short" ? "short" : hair.length <= BUZZ ? "buzz" : "crop"
    ];
    const lengths: Float64Array = new Float64Array(roots.length);
    let totalLength: number = 0;
    for (let i: number = 0; i < roots.length; ++i) {
      const len: number = metres * shareHumanHairLength(cranium, flow, roots[i]!.position);
      lengths[i] = len;
      totalLength += len;
    }
    const mean: number = (slack * totalLength) / roots.length;
    for (let index: number = 0; index < roots.length; ++index) {
      const root: IRoot = roots[index]!;
      const length: number = lengths[index]!;
      const axis: number = slack * length;
      const steps: number = count(axis);
      // Easing a curl or rounding a tight bend under an ear consumes arc.
      // Run the comb on until the guide holds the full straightened length.
      let finished: boolean = false;
      for (let extent: number = steps; extent <= LONGEST * steps; extent *= 2) {
        const combed: number[] = combHumanHair(cranium, flow, {
          position: root.position, normal: root.normal, length: axis, mean, steps, extent, index,
        });
        const laid: number[] = helix === null
          ? combed
          : curlHumanHair(cranium, combed, helix, root.phase, axis);
        const rounded: boolean = roundHumanHairTurns(cranium, laid);
        // With no rounded turn the straight guide already holds its length.
        if (helix === null && extent === steps && !rounded) {
          lay(laid);
          finished = true;
          break;
        }
        const guide: number[] | null = cutHumanHair(laid, length);
        if (guide !== null) {
          lay(guide);
          finished = true;
          break;
        }
      }
      if (!finished) throw new Error("A draped guide never reaches its length.");
    }
  }
  const rootNormals: Float64Array = new Float64Array(3 * roots.length);
  for (let i: number = 0; i < roots.length; ++i) {
    const n: AutoMovieVector3Tuple = roots[i]!.normal;
    const i3: number = 3 * i;
    rootNormals[i3] = n[0];
    rootNormals[i3 + 1] = n[1];
    rootNormals[i3 + 2] = n[2];
  }
  const strands: IHumanHairStrands = {
    points: Float64Array.from(points),
    starts: Uint32Array.from(starts),
    normals: rootNormals,
  };
  const cards: () => IAutoMovieMesh = prepareHumanHairCards(
    strands, layout.width, helix === null ? hem : null, cranium.surface, cranium.centre,
  );
  return {
    generation,
    guides: roots.length,
    strands,
    create(): IAutoMovieMesh {
      if (surface.generation !== generation)
        throw new Error("Stale scalp generation.");
      return cards();
    },
  };
}

/** One sampled root and the turn of its curl. */
interface IRoot {
  readonly position: AutoMovieVector3Tuple;
  readonly normal: AutoMovieVector3Tuple;
  readonly phase: number;
}

/** Steps of a guide, the 20 points of CharBaby's length-locked comb. */
const STEPS: number = 19;

/** Chords per turn, which hold a helix within 1 - cos(pi / 8) of its radius. */
const CHORDS: number = 8;

/**
 * Axis combed for a wound guide at most, in multiples of its helix's own. Each
 * step advances along the axis, so a guide that stays shorter is a fault.
 */
const LONGEST: number = 8;

function extent(points: readonly number[]): number {
  let sum: number = 0;
  for (let at: number = 3; at < points.length; at += 3)
    sum += Math.hypot(
      points[at]! - points[at - 3]!, points[at + 1]! - points[at - 2]!, points[at + 2]! - points[at - 1]!,
    );
  return sum;
}

/** Longest crop of CharBaby's `cropped_buzz_fade` family, millimetres. */
const BUZZ: number = 30;
