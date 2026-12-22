import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import { HUMAN_HAIR_BASE } from "./HUMAN_HAIR_BASE";
import { HUMAN_HAIR_FLOWS } from "./HUMAN_HAIR_FLOWS";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairAllocation } from "./IHumanHairAllocation";
import type { IHumanHairFlow } from "./IHumanHairFlow";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpSite } from "./IHumanScalpSite";
import { aimHumanHairGrowth } from "./aimHumanHairGrowth";
import { combHumanHair } from "./combHumanHair";
import { countHumanHairSteps } from "./countHumanHairSteps";
import { curlHumanHair } from "./curlHumanHair";
import { cutHumanHair } from "./cutHumanHair";
import { launchHumanHair } from "./launchHumanHair";
import { layHumanHairBase } from "./layHumanHairBase";
import { phaseHumanHairLock } from "./phaseHumanHairLock";
import { prepareHumanBobComb } from "./prepareHumanBobComb";
import { prepareHumanHairCards } from "./prepareHumanHairCards";
import { roundHumanHairTurns } from "./roundHumanHairTurns";
import { sampleHumanHairAxis } from "./sampleHumanHairAxis";
import { shareHumanHairLength } from "./shareHumanHairLength";
import { thinHumanHair } from "./thinHumanHair";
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
 * Flat guides follow the combed ones when the layout has a base. They run along
 * the growth of standing hair, the launch of swept hair, and away from the
 * parting over the front of a bob.
 *
 * @param surface Skin sampled once per root.
 * @param cranium Head the guides stay outside.
 * @param hair Cut with a curl class that has a helix.
 * @param layout Cards, azimuth cells and hairline.
 * @throws {RangeError} When the cut reaches the shoulders, or when a bob's
 *   level leaves roots uncut or cannot be reached.
 */
export function prepareHumanDrapedHair(
  surface: IHumanScalpSurface,
  cranium: IHumanHairCranium,
  hair: Pick<IAutoMovieHumanScalpHair, "curl" | "length" | "style">,
  layout: IHumanHairAllocation & {
    readonly sectors: number;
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
  function plant(count: number): IRoot[] {
    const planted: IRoot[] = [];
    visitHumanScalpSites(
      surface,
      count,
      layout.sectors,
      layout.boundary,
      (site: IHumanScalpSite): void => {
        const { position, normal }: IHumanScalpSite["sample"] = site.sample;
        planted.push({
          position: [...position],
          normal: [...normal],
          phase: phaseHumanHairLock(site.azimuth, site.polar),
        });
      },
    );
    return planted;
  }
  const roots: IRoot[] = plant(layout.count);
  const flats: IRoot[] = layout.base === undefined ? [] : plant(layout.base.count);
  if (surface.generation !== generation)
    throw new Error("Stale scalp generation.");

  // A helix spends only this share of its arc along its axis.
  const slack: number = helix === null
    ? 1
    : helix.pitch / Math.hypot(helix.pitch, 2 * Math.PI * helix.radius);
  const points: number[] = [];
  const starts: number[] = [0];
  function lay(guide: readonly number[]): void {
    const neck: number = cranium.neck;
    for (let k: number = 1; k < guide.length; k += 3)
      if (guide[k]! < neck) throw new RangeError(shoulders);
    for (let k: number = 0; k < guide.length; ++k) points.push(guide[k]!);
    starts.push(points.length / 3);
  }
  /** Lay the flat guides, given each one's direction and the hair there. */
  function layBase(
    aim: (root: IRoot, index: number) => AutoMovieVector3Tuple,
    longest: (root: IRoot) => number,
  ): void {
    for (let index: number = 0; index < flats.length; ++index) {
      const root: IRoot = flats[index]!;
      const direction: AutoMovieVector3Tuple = aim(root, index);
      const along: AutoMovieVector3Tuple = Vector.unit(Vector.combine([
        [1, direction],
        [-Vector.dot(direction, root.normal), root.normal],
      ])) ?? aimHumanHairGrowth(cranium, root.position, root.normal);
      lay(layHumanHairBase(
        cranium, root.position, root.normal, along, Math.min(HUMAN_HAIR_BASE.length, longest(root)),
      ));
    }
  }
  if (hem !== null) {
    for (const flat of flats)
      if (flat.position[1] <= hem)
        throw new RangeError(`hair.length ${hair.length} mm cuts the bob above part of its hairline.`);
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
      const hung: number = bob.length(root.position);
      const combed: number[] | null = bob.comb(
        root.position,
        root.normal,
        Math.max(STEPS, Math.ceil(hung / CHORD)),
      );
      if (combed === null)
        throw new RangeError(`hair.length ${hair.length} mm is a level the bob cannot hang to.`);
      let guide: number[] = combed;
      if (helix !== null) {
        const axis: number[] = sampleHumanHairAxis(combed, helix);
        guide = curlHumanHair(cranium, axis, helix, root.phase, extent(axis), root.normal);
      }
      roundHumanHairTurns(cranium, guide);
      lay(helix === null ? thinHumanHair(cranium, guide, SAG) : guide);
    }
    layBase(
      ({ position, normal }: IRoot, index: number): AutoMovieVector3Tuple => {
        const growth: AutoMovieVector3Tuple = aimHumanHairGrowth(cranium, position, normal);
        const front: number = Math.min(1, Math.max(0,
          (position[0] - cranium.centre[0]) / cranium.depth / 0.7 + 0.7));
        // Roots within 11 mm of the midline fall to either side, as combed ones.
        const seam: number = 0.011 * (2 * ((index * Math.SQRT2) % 1) - 1);
        const side: number = position[2] - cranium.centre[2] + seam >= 0 ? 1 : -1;
        return Vector.combine([[1 - front, growth], [front, [0, -0.3, side]]]);
      },
      ({ position }: IRoot): number => 0.8 * (position[1] - hem),
    );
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
      const steps: number = countHumanHairSteps(helix, axis, layout.steps ?? STEPS);
      // Easing a curl or rounding a tight bend under an ear consumes arc.
      // Run the comb on until the guide holds the full straightened length.
      let finished: boolean = false;
      for (let extent: number = steps; extent <= LONGEST * steps; extent *= 2) {
        const combed: number[] = combHumanHair(cranium, flow, {
          position: root.position, normal: root.normal, length: axis, mean, steps, extent, index,
        });
        const laid: number[] = helix === null
          ? combed
          : curlHumanHair(cranium, combed, helix, root.phase, axis, root.normal);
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
    layBase(
      ({ position, normal }: IRoot): AutoMovieVector3Tuple => flow.spike > 0
        ? aimHumanHairGrowth(cranium, position, normal)
        : launchHumanHair(cranium, flow, position, normal),
      ({ position }: IRoot): number => metres * shareHumanHairLength(cranium, flow, position),
    );
  }
  const guides: number = roots.length + flats.length;
  const rootNormals: Float64Array = new Float64Array(3 * guides);
  for (let i: number = 0; i < guides; ++i)
    rootNormals.set((roots[i] ?? flats[i - roots.length]!).normal, 3 * i);
  const strands: IHumanHairStrands = {
    points: Float64Array.from(points),
    starts: Uint32Array.from(starts),
    normals: rootNormals,
  };
  const widths: Float64Array = new Float64Array(guides).fill(layout.width);
  if (layout.base !== undefined) widths.fill(layout.base.width, roots.length);
  const cards: () => IAutoMovieMesh = prepareHumanHairCards(
    strands, widths, helix === null ? hem : null, cranium.surface, cranium.centre,
  );
  return {
    generation,
    guides,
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

/** ESTIMATE: longest step at which a bob is combed, metres. */
const CHORD: number = 0.012;

/** ESTIMATE: largest distance of a dropped point of a bob from its card, metres. */
const SAG: number = 0.00015;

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
