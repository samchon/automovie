import {
  AutoMovieGeometryConicOperations as Conic,
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryLoftViewSource,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
  IAutoMovieViewPartTop,
} from "@automovie/interface";

import type { AutoMovieHumanNativeFamily } from "../../../generation/body/surface/AutoMovieHumanNativeFamily";
import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { humanNativeCalipersRead } from "../../calibration/native-calipers/humanNativeCalipersRead";
import { humanNativeControlLawOutline } from "../../calibration/native-control-law/humanNativeControlLawOutline";
import { humanResultReason } from "../../result/humanResultReason";
import { humanNativeScaleProfileCreate } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileOf } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileOf";
import { canShareHumanConicLoftResolver } from "../conic-loft/canShareHumanConicLoftResolver";
import { humanConicLoftMirror } from "../conic-loft/humanConicLoftMirror";
import { humanConicLoftPart } from "../conic-loft/humanConicLoftPart";
import { humanConicLoftPhaseCount } from "../conic-loft/humanConicLoftPhaseCount";
import { humanConicLoftSampled } from "../conic-loft/humanConicLoftSampled";
import { chooseHumanNativeSource } from "../native-source-authority/chooseHumanNativeSource";
import { equalHumanNativeSourceControls } from "../native-source-authority/equalHumanNativeSourceControls";
import { readHumanNativeSourceEnds } from "../native-source-authority/readHumanNativeSourceEnds";
import { readNamedHumanNativeSource } from "../native-source-authority/readNamedHumanNativeSource";
import { reflectHumanNativeSourceAxis } from "../native-source-authority/reflectHumanNativeSourceAxis";
import { sampleHumanNativeSourceRows } from "../native-source-authority/sampleHumanNativeSourceRows";
import { humanNativeSourceLawCreate } from "../native-source-law/humanNativeSourceLawCreate";
import type { IPreparedSource } from "./IPreparedSource";
import type { IVectorPlan } from "./IVectorPlan";
import { equalHumanNativeFamilyTips } from "./equalHumanNativeFamilyTips";
import { humanNativeFamilyVector } from "./humanNativeFamilyVector";

/**
 * Generate complete planar controls, independent fixed-direction features and native source functions together.
 */
export function humanNativeFamilyCreate(
  spec: AutoMovieHumanNativeFamily.ISpec,
): IAutoMovieHumanConicLoft.IFamily {
  const prior: IAutoMovieHumanConicLoft.IFamily = spec.original;
  const stored: IAutoMovieViewPart | undefined = spec.originals.get(prior.name);
  if (stored === undefined)
    throw new Error("native original controls absent for " + prior.name);
  const original: IAutoMovieViewPart = stored;
  // Knots, source rows and cap boundaries often share the same material address.
  const addresses: Map<number, number> = new Map();
  function station(s: number): number {
    const hit: number | undefined = addresses.get(s);
    if (hit !== undefined) return hit;
    const target: number = spec.station(s);
    if (!Number.isFinite(target))
      throw new Error("Nonfinite native station map at " + s);
    addresses.set(s, target);
    return target;
  }
  function centreAt(s: number): AutoMovieVector2Tuple {
    return spec.centre === undefined ? [0, 0] : spec.centre.jet(s).value;
  }
  const plan: IVectorPlan = { layout: prior.layout };
  const mapped: number[] = prior.knots.map(station);
  // Equal knot values cannot establish constancy between profile breaks.
  const firstScale: AutoMovieVector2Tuple = [...spec.scale(prior.knots[0]!)];
  const profile: AutoMovieHumanNativeScaleProfile.IScale | null =
    humanNativeScaleProfileOf(spec.scale);
  let uniform: boolean =
    (profile === null ||
      profile.constant !== null) &&
      firstScale[0] === firstScale[1];
  const columns: number[][] = prior.knots.map((
    s: number,
    k: number,
  ): number[] => {
    const scale: AutoMovieVector2Tuple = k === 0 ? firstScale : spec.scale(s);
    if (!(scale[0] > 0 && scale[1] > 0 && scale.every(Number.isFinite)))
      throw new Error("Native section scales must be positive and finite at " + s);
    if (
      scale[0] !== firstScale[0] || scale[1] !== firstScale[1] || mapped[k] !== s
    )
      uniform = false;
    const values: number[] = prior.values.map((row: number[]): number => row[k]!);
    return scale[0] === 1 && scale[1] === 1
      ? values
      : humanNativeFamilyVector(values, plan, scale, centreAt(s));
  });
  const values: number[][] = prior.values.map(
    (_: number[], f: number): number[] =>
      columns.map((column: number[]): number => column[f]!),
  );
  function mapCentre(
    s: number,
    point: AutoMovieVector2Tuple,
    inverse: boolean,
  ): AutoMovieVector2Tuple {
    const factors: AutoMovieVector2Tuple = spec.scale(s);
    const centre: AutoMovieVector2Tuple = centreAt(s);
    function map(k: 0 | 1): number {
      if (inverse) return centre[k] + (point[k] - centre[k]) / factors[k];
      return spec.centre === undefined
        ? point[k] * factors[k]
        : centre[k] + factors[k] * (point[k] - centre[k]);
    }
    return [map(0), map(1)];
  }
  function tip(
    end: IAutoMovieHumanConicLoft.ITip | null,
  ): IAutoMovieHumanConicLoft.ITip | null {
    return end === null ? null : {
      ...end,
      from: station(end.from),
      tip: station(end.tip),
      ...(end.centre === undefined ? {} : { centre: mapCentre(end.from, end.centre, false) }),
    };
  }
  const made: IAutoMovieHumanConicLoft.IFamily = {
    ...spec.bone,
    knots: mapped,
    values,
    reliefs: spec.features,
    ...(prior.tips === undefined
      ? {}
      : { tips: [tip(prior.tips[0]), tip(prior.tips[1])] }),
  };
  let rows: number[] | undefined;
  let material: boolean = false;
  let prepared: IPreparedSource | undefined;
  /**
   * The caller cap/scalar scope is prepared once, independently of tessellation.
   */
  function prepareSource(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IPreparedSource {
    const selected: IAutoMovieViewPart | undefined = spec.authority === undefined
      ? undefined
      : chooseHumanNativeSource(spec.authority, family, made, spec.originals);
    if (
      prepared === undefined ||
      !canShareHumanConicLoftResolver(prepared, family) ||
      !equalHumanNativeFamilyTips(prepared.tips, family.tips) || prepared.name !== family.name || prepared.selected !== selected
    ) {
      // A named authority supplies complete controls without canonical reconstruction.
      if (selected === undefined && rows === undefined) {
        rows = original.stations.map(station);
        material = profile !== null &&
          prior.knots.every((s: number, i: number): boolean => mapped[i] === s) &&
          original.stations.every((s: number, i: number): boolean => rows![i] === s);
      }
      const sameControls: boolean = selected !== undefined || equalHumanNativeSourceControls(
        family,
        made,
      );
      // Refinement adds only interior rows. For an open end the outer
      // station comes from the request, for a closed end from its pole.
      // Choosing an existing scalar source needs no throwaway loft.
      function matchesScope(): boolean {
        if (!equalHumanNativeFamilyTips(family.tips, made.tips)) return false;
        const [bottom, top] = family.tips ?? [null, null];
        return (bottom !==
          null) === (original.pole === "bottom" ||
          original.pole === "both") &&
          (top !==
            null) === (original.pole === "top" ||
            original.pole === "both") &&
          (bottom?.tip ?? rows![0]) === original.stations[0] &&
          (top?.tip ?? rows!.at(-1)) === original.stations.at(-1);
      }
      // A request whose caps differ from the generated family's (production drops a limb's distal cap, as its original source does)
      // has its own source function: the original controls under the requested caps, unscaled. A jet-carrying scale applies to that
      // function as it does to the stored original; scaling its knot controls instead would miss the law between the family's knots.
      function uncap(
        end: IAutoMovieHumanConicLoft.ITip | null,
      ): IAutoMovieHumanConicLoft.ITip | null {
        return end === null || end.centre === undefined
          ? end
          : {
              ...end,
              centre: mapCentre(end.from, end.centre, true),
            };
      }
      function requested(): IAutoMovieViewPart {
        return humanConicLoftPart(
          {
            ...family,
            native: undefined,
            reliefs: undefined,
            turn: undefined,
            values: prior.values,
            knots: prior.knots,
            ...(family.tips === undefined
              ? {}
              : { tips: [uncap(family.tips[0]), uncap(family.tips[1])] }),
          },
          original.stations,
        );
      }
      // A scaling centre moves coordinates as a station function even under a constant ratio, so only the function law can carry
      // it; an exact unit ratio leaves every coordinate where it is and keeps the paths below.
      const centred: boolean =
        spec.centre !== undefined &&
        !(
          (uniform || (profile !== null && profile.constant !== null)) &&
          firstScale[0] === 1 &&
          firstScale[1] === 1
        );
      if (
        centred &&
        selected === undefined &&
        !(sameControls && profile !== null && material)
      )
        throw new Error(
          "a scaling centre needs a jet-carrying scale on unchanged controls in the family's own material stations: " +
            family.name,
        );
      function resolveSource(): IAutoMovieViewPart {
        if (selected !== undefined) return selected;
        if (sameControls) {
          const sameCaps: boolean = matchesScope();
          if (sameCaps && uniform && !centred)
            return humanNativeSourceLawCreate(original, spec.axis, firstScale, []);
          if (profile !== null && material)
            return humanNativeSourceLawCreate(
              sameCaps ? original : requested(),
              spec.axis,
              profile,
              [],
              centred ? spec.centre : undefined,
            );
        }
        const registered = humanConicLoftPart(
          { ...family, native: undefined, reliefs: undefined, turn: undefined },
          rows!,
        );
        if (!spec.digitSections) return registered;
        // Registering the web changes the conic fit, including between
        // unchanged knots. Restore only the two measured diameters. Keep
        // every fitted knot fixed, including the parent's landing points.
        const sites: [number, AutoMovieVector2Tuple][] = family.knots.map(
          (s) => [s, [1, 1]],
        );
        for (const [s, ratio] of spec.digitSections) {
          const rest = humanNativeCalipersRead(original, s);
          const actual = humanNativeCalipersRead(registered, s);
          const depth = rest.depth * ratio[0] / actual.depth;
          const breadth = rest.breadth * ratio[1] / actual.breadth;
          if (family.knots.includes(s)) {
            if (Math.abs(depth - 1) > 1e-12 || Math.abs(breadth - 1) > 1e-12)
              throw new Error("Digit caliper conflicts with its root landing at " + s);
          } else sites.push([s, [depth, breadth]]);
        }
        return humanNativeSourceLawCreate(
          registered, spec.axis,
          humanNativeScaleProfileCreate(sites.sort(([a], [b]) => a - b)), [],
        );
      }
      const source: IAutoMovieViewPart = resolveSource();
      const sourceEnds: ReturnType<typeof readHumanNativeSourceEnds> =
        spec.protection.length === 0 ? {} : readHumanNativeSourceEnds(source);
      function scalar(
        next: IAutoMovieViewPart.IOutline,
        select: (part: IAutoMovieViewPart) => IAutoMovieViewPart.IOutline,
        radial: boolean,
        label: string,
      ): IAutoMovieViewPart.IOutline {
        let result: IAutoMovieViewPart.IOutline = next;
        for (const owner of spec.protection) {
          const target: IAutoMovieViewPart | undefined = owner.sources.get(
            selected === undefined ? prior.name : family.name,
          );
          if (target === undefined)
            throw new Error(
              "native shared boundary source absent: " + prior.name,
            );
          try {
            result = humanNativeControlLawOutline(
              select(target),
              result,
              owner.requirement,
              radial ? readHumanNativeSourceEnds(target) : {},
              radial ? sourceEnds : {},
            );
          } catch (error: unknown) {
            throw new Error(
              `${family.name} ${label}: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        }
        return result;
      }
      function quarters<T>(
        items: IAutoMovieViewPart.IQuarters<T>,
        apply: (item: T, k: number) => T,
      ): IAutoMovieViewPart.IQuarters<T> {
        return items.map(apply) as IAutoMovieViewPart.IQuarters<T>;
      }
      function top(part: IAutoMovieViewPart): IAutoMovieViewPartTop {
        if (part.fullness.kind !== "top")
          throw new Error(
            "native shared control target requires complete top source",
          );
        return part.fullness;
      }
      let fullness: IAutoMovieViewPart.IFullness = source.fullness;
      if (spec.protection.length !== 0) {
        if (fullness.kind !== "top")
          throw new Error(
            "native protected source needs complete top controls",
          );
        function split(
          item: IAutoMovieViewPart.ISplit,
          select: (part: IAutoMovieViewPart) => IAutoMovieViewPart.ISplit,
          label: string,
        ): IAutoMovieViewPart.ISplit {
          return ({
            u: scalar(item.u, (p) => select(p).u, true, label + ".u"),
            v: scalar(item.v, (p) => select(p).v, true, label + ".v"),
            angle: scalar(
              item.angle,
              (p) => select(p).angle,
              false,
              label + ".angle",
            ),
            shoulder: scalar(
              item.shoulder,
              (p) => select(p).shoulder,
              false,
              label + ".shoulder",
            ),
          });
        }
        fullness = {
          ...fullness,
          shoulders: quarters(fullness.shoulders, (item, q) =>
            scalar(item, (p) => top(p).shoulders[q]!, false, "shoulders." + q),
          ),
          ...(fullness.touch === undefined
            ? {}
            : {
                touch: quarters(fullness.touch, (item, q) =>
                  scalar(item, (p) => top(p).touch![q]!, true, "touch." + q),
                ),
              }),
          ...(fullness.splits === undefined
            ? {}
            : {
                splits: quarters(fullness.splits, (item, q) =>
                  split(item, (p) => top(p).splits![q]!, "splits." + q),
                ),
              }),
          ...(fullness.pieces === undefined
            ? {}
            : {
                pieces: quarters(fullness.pieces, (items, q) =>
                  items.map((item, j) =>
                    split(
                      item,
                      (p) => top(p).pieces![q]![j]!,
                      "pieces." + q + "." + j,
                    ),
                  ),
                ),
              }),
        };
      }
      const resolved: IAutoMovieViewPart = {
        ...source,
        axis: selected?.axis ?? spec.axis,
        front:
          spec.protection.length === 0
            ? source.front
            : {
                positive: scalar(
                  source.front.positive,
                  (p) => p.front.positive,
                  true,
                  "front.positive",
                ),
                negative: scalar(
                  source.front.negative,
                  (p) => p.front.negative,
                  true,
                  "front.negative",
                ),
              },
        side:
          spec.protection.length === 0
            ? source.side
            : {
                positive: scalar(
                  source.side.positive,
                  (p) => p.side.positive,
                  true,
                  "side.positive",
                ),
                negative: scalar(
                  source.side.negative,
                  (p) => p.side.negative,
                  true,
                  "side.negative",
                ),
              },
        fullness,
      };
      const native = AutoMovieGeometryLoftViewSource.create(resolved);
      if (native === null || !native.success)
        throw new Error("native sampling source unavailable: " + family.name);
      const girth: number = Math.max(
        ...resolved.stations.map((s: number): number => {
          const rowResult = AutoMovieGeometryLoftViewRead.values(native.value, s);
          if (!rowResult.success) throw new Error(humanResultReason(rowResult));
          const row = rowResult.value;
          const a: number = (row.extents[0]! + row.extents[2]!) / 2,
            b: number = (row.extents[1]! + row.extents[3]!) / 2;
          return Conic.ellipsePerimeterRamanujan1(a, b);
        }),
      );
      prepared = {
        values: family.values,
        knots: family.knots,
        layout: family.layout,
        curvatureMatch: family.curvatureMatch,
        tips: family.tips,
        source: resolved,
        selected,
        name: family.name,
        girth,
      };
    }
    return prepared!;
  }
  made.native = {
    axis: spec.authority === undefined ? spec.axis : readNamedHumanNativeSource(spec.authority, made.name).axis,
    source: (family: IAutoMovieHumanConicLoft.IFamily): IAutoMovieViewPart => ({
      ...prepareSource(family).source,
      name: family.name,
      ...(family.reliefs === undefined || family.reliefs.length === 0
        ? { reliefs: undefined }
        : { reliefs: family.reliefs }),
    }),
    part: (
      family: IAutoMovieHumanConicLoft.IFamily,
      requested: number[],
    ): IAutoMovieViewPart => {
      // Layer/refinement requests cannot select another scalar function.
      if (
        requested.length < 2 ||
        requested.some(
          (s: number, k: number): boolean =>
            !Number.isFinite(s) || (k > 0 && s <= requested[k - 1]!),
        )
      )
        throw new Error("native sampling stations must increase");
      const prepared: IPreparedSource = prepareSource(family);
      const [bottom, top] = family.tips ?? [null, null];
      const stations: number[] = sampleHumanNativeSourceRows(spec.authority?.sampling, [
        ...new Set([
          ...prepared.source.stations.filter(
            (s: number): boolean =>
              (bottom !== null && s <= bottom.from) ||
              (top !== null && s >= top.from),
          ),
          ...requested.filter(
            (s: number): boolean =>
              (bottom === null || s > bottom.from) &&
              (top === null || s < top.from),
          ),
        ]),
      ].sort((a: number, b: number): number => a - b),
        [prepared.source.stations[0]!, prepared.source.stations.at(-1)!]);
      const actual: IAutoMovieViewPart = {
        ...prepared.source,
        name: family.name,
        axis: prepared.source.axis,
        stations,
        samples: humanConicLoftPhaseCount(family, prepared.girth),
        phases: undefined,
        ...(family.reliefs === undefined || family.reliefs.length === 0
          ? { reliefs: undefined }
          : { reliefs: family.reliefs }),
      };
      // Match the ordinary producer's sampling scope: cap starts are
      // regular wall rings, while a collapsed pole has no turning chord.
      const wall: number[] = stations.filter(
        (s: number): boolean =>
          (bottom === null || s >= bottom.from) &&
          (top === null || s <= top.from),
      );
      return humanConicLoftSampled(family, actual, wall);
    },
    mirror: (
      family: IAutoMovieHumanConicLoft.IFamily,
      name: string,
    ): IAutoMovieHumanConicLoft.IFamily => {
      if (spec.authority !== undefined)
        chooseHumanNativeSource(spec.authority, family, made, spec.originals);
      const mirrored: IAutoMovieHumanConicLoft.IFamily = humanConicLoftMirror(
        { ...family, native: undefined },
        name,
      );
      // The twin's chart has its v negated (H.mirror), so its scaling centre is the same line with v and its derivatives negated.
      const line: AutoMovieHumanNativeScaleProfile.ICentre | undefined = spec.centre;
      const reflectedFamily: IAutoMovieHumanConicLoft.IFamily = humanNativeFamilyCreate({
        ...spec,
        ...(line === undefined
          ? {}
          : {
              centre: {
                breaks: line.breaks,
                jet: (s: number): AutoMovieHumanNativeScaleProfile.IJet => {
                  const jet: AutoMovieHumanNativeScaleProfile.IJet = line.jet(s);
                  return {
                    value: [jet.value[0], -jet.value[1]],
                    first: [jet.first[0], -jet.first[1]],
                    second: [jet.second[0], -jet.second[1]],
                  };
                },
              },
            }),
        original: humanConicLoftMirror(prior, name),
        bone: humanConicLoftMirror(spec.bone, name),
        axis: spec.authority === undefined ? reflectHumanNativeSourceAxis(spec.axis) : readNamedHumanNativeSource(spec.authority, name).axis,
        features: mirrored.reliefs ?? [],
      });
      return {
        ...reflectedFamily,
        ...mirrored,
        ...(spec.authority === undefined ? {} : {
          values: reflectedFamily.values, knots: reflectedFamily.knots,
          layout: reflectedFamily.layout, tips: reflectedFamily.tips,
        }),
        native: reflectedFamily.native,
      };
    },
  };
  return made;
}
