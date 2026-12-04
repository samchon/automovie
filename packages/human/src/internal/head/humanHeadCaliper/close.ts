import { AutoMovieEngineIllinois, AutoMovieEngineViewOutline, AutoMovieEngineViewOutlineRead } from "@automovie/engine";
import type { IAutoMovieConstructionOutline, IAutoMovieConstructionView, IAutoMovieHumanHeadLayout, IAutoMovieViewOutline, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanHeadMassPart } from "../../../generation/AutoMovieHumanHeadMassPart";
import { AutoMovieHumanHeadTree } from "../../../generation/AutoMovieHumanHeadTree";
import { AutoMovieHumanHeadVault } from "../../../generation/AutoMovieHumanHeadVault";

export function close(
  plan: IAutoMovieHumanHeadLayout,
  bottom?: number,
  faceExponent?: number,
): IAutoMovieHumanHeadLayout {
  if (
    plan.reach <= 0 || plan.length <= 0
  )
    throw new Error(
      "Cranial caliper needs positive initial reach and public length",
    );
  const base: Source = AutoMovieHumanHeadTree.source(
    AutoMovieHumanHeadMassPart.of(plan, faceExponent, bottom),
  );
  const shifted: Source = AutoMovieHumanHeadTree.source(
    AutoMovieHumanHeadMassPart.of(
      { ...plan, reach: 2 * plan.reach },
      faceExponent,
      bottom,
    ),
  );
  const first: IAutoMovieViewPart.IOutline = base.part.front.negative;
  const second: IAutoMovieViewPart.IOutline = shifted.part.front.negative;
  if (
    first.range !== undefined ||
    second.range !== undefined ||
    JSON.stringify(first.parameter) !== JSON.stringify(second.parameter) ||
    first.knots.length !== second.knots.length ||
    first.knots.some((k: IAutoMovieViewPart.IKnot, i: number): boolean => {
      const other: IAutoMovieViewPart.IKnot = second.knots[i]!;
      return (
        k.station !== other.station ||
        k.site !== other.site ||
        (k.jet === undefined) !== (other.jet === undefined) ||
        (k.jet !== undefined &&
          other.jet !== undefined &&
          ((k.jet.first === null) !== (other.jet.first === null) ||
            (k.jet.second === null) !== (other.jet.second === null)))
      );
    })
  )
    throw new Error(
      "Cranial caliper requires its unchanged posterior partition, parameter and explicit-jet pattern without nonlinear range admission",
    );
  const lower: number = named(base.part.front.negative, "tragion");
  const upper: number = first.knots.at(-1)!.station;
  const glabella: number = named(base.part.front.positive, "glabella");
  fixed(base.view);
  const frontResult: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create(base.part.front.positive, {
      top: upper,
    });
  if (!frontResult.success)
    throw new Error(`Cranial glabella source: ${frontResult.detail}`);
  const front: IAutoMovieViewOutline.IOutline = frontResult.value;
  const targetValueResult = AutoMovieEngineViewOutlineRead.value(
    front,
    glabella,
  );
  if (!targetValueResult.success)
    throw new Error(`Cranial glabella source: ${targetValueResult.reason}`);
  const targetValue = targetValueResult.value;

  const measured: Map<number, number> = new Map();
  function maximum(reach: number): number {
    const previous: number | undefined = measured.get(reach);
    if (previous !== undefined) return previous;
    const share: number = (reach - plan.reach) / plan.reach;
    const curveResult: IAutoMovieViewOutline.IResult =
      AutoMovieEngineViewOutline.create(
        {
          ...first,
          knots: first.knots.map(
            (
              k: IAutoMovieViewPart.IKnot,
              i: number,
            ): IAutoMovieViewPart.IKnot => ({
              ...k,
              value: k.value + share * (second.knots[i]!.value - k.value),
              ...(k.jet === undefined
                ? {}
                : {
                    jet: {
                      first:
                        k.jet.first === null
                          ? null
                          : k.jet.first +
                            share *
                              (second.knots[i]!.jet!.first! - k.jet.first),
                      second:
                        k.jet.second === null
                          ? null
                          : k.jet.second +
                            share *
                              (second.knots[i]!.jet!.second! - k.jet.second),
                    },
                  }),
            }),
          ),
        },
        { top: upper },
      );
    if (!curveResult.success)
      throw new Error(`Cranial posterior family: ${curveResult.detail}`);
    const curve: IAutoMovieViewOutline.IOutline = curveResult.value;
    const candidatesResult = AutoMovieEngineViewOutline.distanceStations(
      curve,
      glabella,
      targetValue,
      [lower, upper],
    );
    if (!candidatesResult.success)
      throw new Error(`Cranial caliper: ${candidatesResult.reason}`);
    const candidates = candidatesResult.value;
    let longest: number = 0;
    for (const station of candidates) {
      const valueResult = AutoMovieEngineViewOutlineRead.value(
        curve,
        station,
      );
      if (!valueResult.success)
        throw new Error(`Cranial caliper reading: ${valueResult.reason}`);
      const value = valueResult.value;
      longest = Math.max(
        longest,
        Math.hypot(station - glabella, value - targetValue),
      );
    }
    measured.set(reach, longest);
    return longest;
  }
  const lo: number = 0;
  let hi: number = 2 * plan.reach;
  for (let i: number = 0; maximum(hi) < plan.length && i < 64; i++) hi *= 2;
  if (
    Math.abs(hi) === Infinity || maximum(lo) > plan.length || maximum(hi) < plan.length
  )
    throw new Error(
      "Public cranial caliper has no nonnegative reach bracket in the retained family",
    );
  const reach: number | null = AutoMovieEngineIllinois.root(
    (candidate: number): number => maximum(candidate) - plan.length,
    lo,
    hi,
    128 * Number.EPSILON * plan.length,
    64,
  );
  if (reach === null || Math.abs(reach) === Infinity)
    throw new Error(
      "Cranial caliper has no selected posterior-reach root",
    );
  const actual: number = maximum(reach);
  if (
    Math.abs(actual) === Infinity || Math.abs(actual - plan.length) > 128 * Number.EPSILON * Math.max(actual, plan.length)
  )
    throw new Error(
      "Cranial caliper maximum-distance residual failed admission",
    );
  const closed: IAutoMovieHumanHeadLayout = { ...plan, reach };
  closed.vault = AutoMovieHumanHeadVault.closing(closed);
  return closed;
}

/*
 * One actual source and the identical metre declaration that produced it.
 */
type Source = { part: IAutoMovieViewPart; view: IAutoMovieConstructionView };

/*
 * Required runtime source site, not a guessed world-height query.
 */
function named(outline: IAutoMovieViewPart.IOutline, site: string): number {
  const knot: IAutoMovieViewPart.IKnot | undefined = outline.knots.find(
    (k: IAutoMovieViewPart.IKnot): boolean => k.site === site,
  );
  if (knot === undefined)
    throw new Error(`Cranial source has no named ${site} station`);
  return knot.station;
}

/*
 * Verify the actual declaration's fixed graph before interpreting a scalar
 * distance in world space.
 */
function fixed(view: IAutoMovieConstructionView): void {
  const axis: IAutoMovieConstructionView["axis"] = view.axis;
  if (
    axis.type !== "parallel" ||
    axis.u.x !== 1 ||
    axis.u.y !== 0 ||
    axis.u.z !== 0 ||
    axis.v.x !== 0 ||
    axis.v.y !== 0 ||
    axis.v.z !== 1
  )
    throw new Error("Cranial caliper requires the actual fixed X/Z chart");
  const lower: number = view.front.negative.knots.find(
    (k: IAutoMovieConstructionOutline["knots"][number]): boolean =>
      k.site === "tragion",
  )!.station;
  const tail: IAutoMovieConstructionOutline["knots"] =
    axis.origin.x.knots.filter(
      (k: IAutoMovieConstructionOutline["knots"][number]): boolean =>
        k.station >= lower,
    );
  if (
    axis.origin.x.parameter !== undefined ||
    tail[0]?.station !== lower ||
    tail.at(-1)?.station !== view.stations.at(-1) ||
    !tail.every(
      (k: IAutoMovieConstructionOutline["knots"][number]): boolean =>
        k.value === tail[0]!.value &&
        k.jet?.first === 0 &&
        k.jet.second === 0,
    )
  )
    throw new Error(
      "Cranial caliper refuses a moving or unproved constant origin X",
    );
  if (
    axis.origin.y.parameter !== undefined ||
    axis.origin.y.range !== undefined ||
    !axis.origin.y.knots.every(
      (k: IAutoMovieConstructionOutline["knots"][number]): boolean =>
        k.value === k.station && k.jet === undefined,
    )
  )
    throw new Error("Cranial caliper requires identity origin Y");
  if (
    axis.origin.z.parameter !== undefined ||
    !axis.origin.z.knots.every(
      (k: IAutoMovieConstructionOutline["knots"][number]): boolean =>
        k.value === 0 &&
        (k.jet === undefined || (k.jet.first === 0 && k.jet.second === 0)),
    )
  )
    throw new Error("Cranial caliper requires zero origin Z");
}
