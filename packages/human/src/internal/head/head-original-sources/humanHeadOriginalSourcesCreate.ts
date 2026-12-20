import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadOriginalSources,
  IAutoMovieHumanPair,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEarFrameOf } from "../head-ear-frame/humanHeadEarFrameOf";
import { buildHumanMeasuredAuricle } from "../head-ear-parts/buildHumanMeasuredAuricle";
import { humanHeadEyePartsOf } from "../head-eye-parts/humanHeadEyePartsOf";
import { humanHeadFeaturesPrepare } from "../head-features/humanHeadFeaturesPrepare";
import { humanHeadInnerPartsOf } from "../head-inner-parts/humanHeadInnerPartsOf";
import { HUMAN_HEAD_ORIGINAL_SOURCES_INNER } from "./HUMAN_HEAD_ORIGINAL_SOURCES_INNER";
import { HUMAN_HEAD_ORIGINAL_SOURCES_TOP } from "./HUMAN_HEAD_ORIGINAL_SOURCES_TOP";
import { humanHeadOriginalSourcesNames } from "./humanHeadOriginalSourcesNames";
import { humanHeadOriginalSourcesTapeInvariant } from "./humanHeadOriginalSourcesTapeInvariant";

/**
 * Retain actual original objects and failures in this one immutable source
 * invocation.
 */
export function humanHeadOriginalSourcesCreate(
  base: IAutoMovieHumanHeadComposer.IBase,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadComposer.IPlaces,
): IAutoMovieHumanHeadOriginalSources.IOutput {
  const known: Set<string> = new Set([
    ...humanHeadOriginalSourcesNames(),
    base.guides.name,
  ]);
  const empty: IAutoMovieHumanHeadComposer.IDefinition = {
    base,
    requestScope: "unrequested",
    parts: [],
    sources: new Map(),
    attachments: [],
    studies: [],
    lofts: new Map(),
    loft(name: string): IAutoMovieViewLoft.IResult {
      throw new Error("No head original was requested: " + name);
    },
  };
  const attempts: IAutoMovieHumanHeadDome.IAttempt[] = [];
  const lofts: Map<string, IAutoMovieViewLoft.IResult> = new Map();
  let top: IAutoMovieHumanHeadFeatures.IPrepared | undefined;
  let complete: IAutoMovieHumanHeadComposer.IDefinition | undefined;

  // The pre-closure host keeps its own attempts and lofts, so a later
  // closed-host request neither repeats nor inherits these records.
  const lowerAttempts: IAutoMovieHumanHeadDome.IAttempt[] = [];
  const lowerLofts: Map<string, IAutoMovieViewLoft.IResult> = new Map();
  let lowerTop: IAutoMovieHumanHeadFeatures.IPrepared | undefined;
  let lowerInner: IAutoMovieHumanHeadFeatures.IFeature[] | undefined;
  let lowerStudies: IAutoMovieViewPart[] | undefined;

  /**
   * Prepare the canonical host and its factories at explicit regional demand.
   */
  function prepare(): IAutoMovieHumanHeadFeatures.IPrepared {
    if (top !== undefined) return top;
    const { plan, part } = base.closed().tape;
    top = humanHeadFeaturesPrepare(
      plan,
      part,
      attempts,
      (side) => buildHumanMeasuredAuricle(
        plan,
        part,
        humanHeadEarFrameOf(plan, part, side === "left" ? 1 : -1, ears[side], places?.ears?.[side]),
      ),
    );
    return top;
  }

  /**
   * Publish only requested actual originals on their host; raw remains an
   * explicit request on these sources.
   */
  function publish(
    host: IHost,
    parts: IAutoMovieHumanHeadFeatures.IFeature[],
    studies: IAutoMovieViewPart[],
    requestScope: NonNullable<
      IAutoMovieHumanHeadComposer.IDefinition["requestScope"]
    >,
    names?: readonly string[],
  ): IAutoMovieHumanHeadComposer.IDefinition {
    const mass: IAutoMovieViewPart = host.part;
    const sources: ReadonlyMap<string, IAutoMovieViewPart> = new Map([
      [mass.name, mass],
      ...parts.map(
        (
          feature: IAutoMovieHumanHeadFeatures.IFeature,
        ): [string, IAutoMovieViewPart] => [feature.part.name, feature.part],
      ),
    ]);
    const relevant: IAutoMovieHumanHeadDome.IAttempt[] =
      requestScope === "complete-regional-catalogue"
        ? host.attempts
        : host.attempts.filter(
            (attempt: IAutoMovieHumanHeadDome.IAttempt): boolean =>
              names?.includes(attempt.name) ?? false,
          );
    return {
      base,
      parts,
      sources,
      attachments: relevant,
      studies,
      lofts: host.lofts,
      requestScope,
      loft(name: string): IAutoMovieViewLoft.IResult {
        const part: IAutoMovieViewPart | undefined =
          sources.get(name) ??
          studies.find(
            (study: IAutoMovieViewPart): boolean => study.name === name,
          );
        if (part === undefined)
          throw new Error(
            "Head original " +
              name +
              " is unavailable: " +
              (host.attempts.find(
                (attempt: IAutoMovieHumanHeadDome.IAttempt): boolean =>
                  attempt.name === name,
              )?.error ?? "no original source in this definition"),
          );

        // The pre-closure mass is exact only on and below nasion, so it is
        // never lofted as the head; the closed host owns that raw request.
        if (part === mass && !host.closed)
          throw new Error(
            "The pre-closure head host is exact only below nasion; request the closed head mass for its raw loft",
          );
        const previous: IAutoMovieViewLoft.IResult | undefined =
          host.lofts.get(name);
        if (previous !== undefined) return previous;
        const result: IAutoMovieViewLoft.IResult =
          part === mass ? base.loft() : AutoMovieGeometryViewLoft.create(part);
        host.lofts.set(name, result);
        return result;
      },
    };
  }

  /**
   * Author exactly the requested tape-invariant originals on the pre-closure
   * host, without the closure.
   */
  function invariant(
    names: readonly string[],
  ): IAutoMovieHumanHeadComposer.IDefinition {
    const host: ICreateHost = base.tapeInvariant;
    lowerTop ??= humanHeadFeaturesPrepare(
      host.plan,
      host.part,
      lowerAttempts,
    );
    const factories: IAutoMovieHumanHeadFeatures.IPrepared = lowerTop;
    const outer: IAutoMovieHumanHeadFeatures.IFeature[] = factories.read(
      names.filter((name: string): boolean =>
        HUMAN_HEAD_ORIGINAL_SOURCES_TOP.has(name),
      ),
    );

    // The nested parts take the mass and the nose as parents; both are the
    // tape-invariant sources, so the nose is read from this same host.
    const inner: IAutoMovieHumanHeadFeatures.IFeature[] = names.some(
      (name: string): boolean => HUMAN_HEAD_ORIGINAL_SOURCES_INNER.has(name),
    )
      ? (lowerInner ??= humanHeadInnerPartsOf(
          host.plan,
          new Map([
            [host.part.name, host.part],
            ["nose", factories.read(["nose"])[0]!.part],
          ]),
          lowerAttempts,
        )).filter((feature: IAutoMovieHumanHeadFeatures.IFeature): boolean =>
          names.includes(feature.part.name),
        )
      : [];
    const studies: IAutoMovieViewPart[] = names.some(
      (name: string): boolean =>
        name.startsWith("globe.") || name.startsWith("fissure."),
    )
      ? (lowerStudies ??= humanHeadEyePartsOf(host.plan)).filter(
          (study: IAutoMovieViewPart): boolean => names.includes(study.name),
        )
      : [];
    return publish(
      {
        part: host.part,
        attempts: lowerAttempts,
        lofts: lowerLofts,
        closed: false,
      },
      [...outer, ...inner],
      studies,
      "selected-tape-invariant",
      names,
    );
  }

  /**
   * The closed host's mass and records, at its explicit demand.
   */
  function closedHost(): IHost {
    return {
      part: base.closed().tape.part,
      attempts,
      lofts,
      closed: true,
    };
  }
  return {
    request(
      names?: readonly string[],
    ): IAutoMovieHumanHeadComposer.IDefinition {
      if (names !== undefined) {
        if (names.length === 0) return empty;
        const unavailable: string[] = names.filter(
          (name: string): boolean => !known.has(name),
        );
        if (unavailable.length !== 0)
          throw new Error(
            "Unknown head original request: " + unavailable.join(", "),
          );
        if (names.every(humanHeadOriginalSourcesTapeInvariant))
          return invariant(names);
      }
      if (names === undefined && complete !== undefined) return complete;
      const factories: IAutoMovieHumanHeadFeatures.IPrepared = prepare();
      if (
        names !== undefined &&
        names.every(
          (name: string): boolean =>
            name === base.guides.name || factories.names.includes(name),
        )
      )
        return publish(
          closedHost(),
          factories.read(names),
          [],
          "selected-top-level",
          names,
        );
      if (complete !== undefined) return complete;
      const { plan, part: mass }: ReturnType<typeof base.closed>["tape"] =
        base.closed().tape;
      const outer: IAutoMovieHumanHeadFeatures.IFeature[] = factories.read();
      const parents: Map<string, IAutoMovieViewPart> = new Map([
        [mass.name, mass],
        ...outer.map(
          (
            feature: IAutoMovieHumanHeadFeatures.IFeature,
          ): [string, IAutoMovieViewPart] => [
            feature.part.name,
            feature.part,
          ],
        ),
      ]);
      complete = publish(
        closedHost(),
        [
          ...outer,
          ...humanHeadInnerPartsOf(plan, parents, attempts),
        ],
        humanHeadEyePartsOf(plan),
        "complete-regional-catalogue",
      );
      return complete;
    },
  };
}

/**
 * One host's mass, its attempt and loft records, and whether it is the closed
 * member.
 */
interface IHost {
  /**
   * The mass the requested originals attach to.
   */
  part: IAutoMovieViewPart;

  /**
   * Dome attempts authored on this host.
   */
  attempts: IAutoMovieHumanHeadDome.IAttempt[];

  /**
   * Raw results already requested on this host.
   */
  lofts: Map<string, IAutoMovieViewLoft.IResult>;

  /**
   * True for the closed member, the only one lofted as the head.
   */
  closed: boolean;
}

interface ICreateHost {
  plan: IAutoMovieHumanHeadLayout;
  part: IAutoMovieViewPart;
}
