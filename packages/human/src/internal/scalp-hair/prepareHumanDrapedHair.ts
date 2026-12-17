import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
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
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";
import { orientHumanShortCut } from "./orientHumanShortCut";
import { phaseHumanHairLock } from "./phaseHumanHairLock";
import { visitHumanScalpSites } from "./visitHumanScalpSites";

/**
 * Drape one cut whose hair bends over the head and hangs.
 *
 * A crop keeps the authored length everywhere and a short cut tapers it to a
 * third, measured along the hair and straightening its curl. A bob instead ends
 * every guide at one level, the authored length below the vertex, so its guides
 * are as long as their way to that level.
 *
 * Every guide ends above the neck's base joint. A longer one would lie on
 * shoulders that move apart from the head, which this cut cannot follow.
 *
 * @param surface Skin sampled once per root.
 * @param cranium Head the guides stay outside.
 * @param hair Cut with a curl class that has a helix.
 * @param layout Number of roots, azimuth cells, hairline and ribbon width.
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
  const flow: IHumanHairFlow = HUMAN_HAIR_FLOWS[hair.style];
  const metres: number = hair.length / 1000;
  const bob: boolean = hair.style === "bob";
  const hem: number | null = bob
    ? cranium.centre[1] + cranium.height - metres
    : null;
  const shoulders: string = `hair.length ${hair.length} mm reaches the shoulders.`;
  if (hem !== null && hem < cranium.neck) throw new RangeError(shoulders);

  const generation: object = surface.generation;
  const roots: { readonly position: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple; readonly share: number; readonly phase: number }[] = [];
  visitHumanScalpSites(
    surface,
    layout.count,
    layout.sectors,
    layout.boundary,
    (site: IHumanScalpSite): void => {
      const { position, normal, tangent }: IHumanScalpSite["sample"] = site.sample;
      roots.push({
        position: [...position],
        normal: [...normal],
        share: hair.style === "short"
          ? orientHumanShortCut(site.azimuth, site.radius, site.polar, normal, tangent).factor
          : 1,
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
  const mean: number = metres * roots.reduce((
    sum: number,
    root: (typeof roots)[number],
  ): number => sum + root.share, 0) /
    roots.length;
  const points: number[] = [];
  const starts: number[] = [0];
  for (const root of roots) {
    const length: number = metres * root.share;
    const axis: number = bob ? length : length * slack;
    const steps: number = helix === null
      ? STEPS
      : Math.max(STEPS, Math.ceil(CHORDS * axis / helix.pitch));
    if (hem !== null && root.position[1] <= hem)
      throw new RangeError(`hair.length ${hair.length} mm cuts the bob above part of its hairline.`);
    const combed: number[] | null = combHumanHair(cranium, flow, {
      position: root.position,
      normal: root.normal,
      length: axis,
      mean: bob ? mean : mean * slack,
      steps,
      hem,
    });
    if (combed === null)
      throw new RangeError(`hair.length ${hair.length} mm is a level the bob cannot hang to.`);
    const guide: number[] = helix === null
      ? combed
      : curlHumanHair(cranium, combed, helix, root.phase, bob ? null : length);
    for (let k: number = 1; k < guide.length; k += 3)
      if (guide[k]! < cranium.neck) throw new RangeError(shoulders);
    for (const value of guide) points.push(value);
    starts.push(points.length / 3);
  }
  const strands: IHumanHairStrands = {
    points: Float64Array.from(points),
    starts: Uint32Array.from(starts),
  };
  const centre: AutoMovieVector3Tuple = Vector.scale(cranium.centre, 1);
  return {
    generation,
    guides: roots.length,
    strands,
    create(representation: "cards" | "direct"): IAutoMovieMesh {
      if (surface.generation !== generation)
        throw new Error("Stale scalp generation.");
      return emitHumanHairRibbons(strands, centre, layout.width, representation);
    },
  };
}

/** Steps of a guide, the 20 points of CharBaby's length-locked comb. */
const STEPS: number = 19;

/** Chords per turn, which hold a helix within 1 - cos(pi / 8) of its radius. */
const CHORDS: number = 8;
