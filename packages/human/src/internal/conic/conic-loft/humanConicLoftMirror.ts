import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { admitHumanConicLeast } from "../admitHumanConicLeast";
import { humanConicSectionDependents } from "../conic-section/humanConicSectionDependents";
import { humanConicSectionFrame } from "../conic-section/humanConicSectionFrame";
import { humanConicSectionLeastOf } from "../conic-section/humanConicSectionLeastOf";
import { humanConicSectionOffsets } from "../conic-section/humanConicSectionOffsets";
import { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";
import { humanConicSectionUnplace } from "../conic-section/humanConicSectionUnplace";

/**
 * The family's twin across the median plane `z = 0`, as a family of its own.
 *
 * The path and the chart seed are reflected, and the roll negated. A
 * path's chart is `v = u x t`, so the reflected path charts the reflected
 * section with `v` negated, which also reverses its travel: the twin's
 * anchors are the original's in reverse order from the first, each extreme
 * with its `v` negated, and the arc after the twin's anchor `j` is the
 * original's arc before its anchor `K - j`. A feature point is read again on
 * the twin's frame from the reflected section at every knot. An inflection's
 * neighbours swap, so its share is `1 - t` and its turn `-d`, and the twin's
 * dependent anchors keep the original's order of resolution. A relief keeps
 * its stations and heights and takes the negated phase window, the reflected
 * axis and its columns in reverse.
 *
 * @param family A family whose layout is not itself a mirror layout.
 * @param name The twin's chain name.
 */
export function humanConicLoftMirror(
  family: IAutoMovieHumanConicLoft.IFamily,
  name: string,
): IAutoMovieHumanConicLoft.IFamily {
  if (family.native !== undefined) return family.native.mirror(family, name);
  const anchors: IAutoMovieHumanConicSection.IAnchor[] =
    family.layout.anchors;
  const K: number = anchors.length;
  if (family.layout.mirror)
    throw new Error(
      "mirror: the layout of " + family.name + " cannot be reflected",
    );
  const { at, shoulders }: { at: number[]; shoulders: number } =
    humanConicSectionOffsets(family.layout);

  // Dependent anchors of one level are resolved in index order, each on the nearest anchors already resolved, so a groove's second
  // inflection stands on its first one's chord. Reversed, the twin would resolve them the other way round; it keeps the original's order
  // by a tie-break under one level.
  const order: number[] = humanConicSectionDependents(family.layout);
  function resolved(
    anchor: IAutoMovieHumanConicSection.IAnchor,
    k: number,
  ): IAutoMovieHumanConicSection.IAnchor {
    return anchor.kind === "m" || anchor.kind === "i"
      ? {
          ...anchor,
          level: (anchor.level ?? 1) + order.indexOf(k) / (2 * order.length),
        }
      : anchor;
  }
  const values: number[][] = [];
  for (let j: number = 0; j < K; ++j) {
    const k: number = (K - j) % K;
    const anchor: IAutoMovieHumanConicSection.IAnchor = anchors[k]!;
    // An inflection stands on its neighbours' chord, and the reversed order swaps its neighbours: its share is read from the other end
    // (`1 - t`), and its turn from the chord, reflected and travelled the other way, changes sign.
    if (anchor.kind === "i") {
      values.push(
        family.values[at[k]!]!.map((t: number): number => 1 - t),
        family.values[at[k]! + 1]!.map((d: number): number => -d),
      );
      continue;
    }
    // A feature point stands on its frame's chord (`AutoMovieHumanConicSection.frame`), and reversed, a run's features stand on other
    // frames (the last one first, on the chord to the next extreme): its numbers are read again below, knot by knot, on the twin's frames.
    if (anchor.kind === "f") {
      values.push(
        family.values[at[k]!]!.map((): number => 0),
        family.values[at[k]! + 1]!.map((): number => 0),
        family.values[at[k]! + 2]!.map((): number => 0),
      );
      continue;
    }
    values.push([...family.values[at[k]!]!]);
    if (anchor.kind !== "m" && anchor.mid !== true)
      values.push(family.values[at[k]! + 1]!.map((v: number): number => -v));
  }
  for (let j: number = 0; j < K; ++j)
    values.push([...family.values[shoulders + (K - j - 1)]!]);
  // Each feature's numbers on the twin: at every knot the original section is resolved, its points reflected (`v` negated) and its
  // tangents reflected and travelled the other way, and each feature is read on its twin frame's chord (`unplace`): the reflected point
  // and direction, so the twin's section at every knot is the original's reflection.
  const twinLayout: IAutoMovieHumanConicSection.ILayout = {
    mirror: false,
    anchors: anchors.map(
      (
        _: IAutoMovieHumanConicSection.IAnchor,
        j: number,
      ): IAutoMovieHumanConicSection.IAnchor => anchors[(K - j) % K]!,
    ),
  };
  const twinAt: number[] = humanConicSectionOffsets(twinLayout).at;
  if (
    anchors.some(
      (anchor: IAutoMovieHumanConicSection.IAnchor): boolean =>
        anchor.kind === "f",
    )
  ) {
    const resolveSection = humanConicSectionPrepare(family.layout);
    family.knots.forEach((_: number, m: number): void => {
      const input = resolveSection(
        family.values.map((field: number[]): number => field[m]!),
      ).input;
      const points: AutoMovieVector2Tuple[] = Array.from(
        { length: K },
        (__: unknown, j: number): AutoMovieVector2Tuple => {
          const p = input.points[(K - j) % K]!;
          return [p[0], -p[1]];
        },
      );
      let previous: number = 0;
      for (let j: number = 0; j < K; ++j) {
        if (anchors[(K - j) % K]!.kind !== "f") continue;
        if (j === 0 || anchors[(K - j + 1) % K]!.kind !== "f") previous = 0;
        const t = input.tangents[(K - j) % K]!;
        const [before, after]: [number, number] =
          humanConicSectionFrame(j, twinLayout);
        const read: { values: [number, number, number]; t: number } =
          humanConicSectionUnplace(
            points[before]!,
            points[after]!,
            points[j]!,
            Math.atan2(t[1], -t[0]),
            previous,
          );
        previous = read.t;
        values[twinAt[j]!]![m] = read.values[0];
        values[twinAt[j]! + 1]![m] = read.values[1];
        values[twinAt[j]! + 2]![m] = read.values[2];
      }
    });
  }
  function flip(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [v[0], v[1], -v[2]];
  }
  const least: IAutoMovieHumanConicSection.ILeast | undefined =
    admitHumanConicLeast(family.layout.least);
  return {
    name,
    centres: family.centres.map(flip),
    halves: [...family.halves],
    up: flip(family.up),
    ...(family.curvatureMatch === undefined
      ? {}
      : {
          curvatureMatch: {
            ...family.curvatureMatch,
            anchor: (K - family.curvatureMatch.anchor) % K,
          },
        }),
    // The reflected chart's `v` is the reflection's negated, so a turn from `u` toward `v` is the reflected turn negated.
    ...(family.roll === undefined
      ? {}
      : {
          roll: {
            knots: [...family.roll.knots],
            values: family.roll.values.map((angle: number): number => -angle),
            ...(family.roll.eases === undefined
              ? {}
              : { eases: [...family.roll.eases] }),
          },
        }),
    // The reflected chart keeps `u` and negates `v`, so the twin's origin line is the original's with its `v` shifts negated.
    ...(family.origin === undefined
      ? {}
      : {
          origin: {
            u: [...family.origin.u],
            v: family.origin.v.map((x: number): number => (x === 0 ? 0 : -x)),
          },
        }),
    // The twin's anchor `j` is the original's `(K - j) % K`, so its arc `j`, from anchor `j` to `j + 1`, is the original's arc `K - 1 - j`
    // run backwards, and a least per arc is read in that order.
    layout: {
      mirror: false,
      anchors: anchors.map(
        (
          _: IAutoMovieHumanConicSection.IAnchor,
          j: number,
        ): IAutoMovieHumanConicSection.IAnchor =>
          resolved(anchors[(K - j) % K]!, (K - j) % K),
      ),
      ...(least === undefined
        ? {}
        : {
            least:
              least.type === "uniform"
                ? least
                : {
                    type: "perArc",
                    shoulders: anchors.map(
                      (
                        _: IAutoMovieHumanConicSection.IAnchor,
                        j: number,
                      ): number =>
                        humanConicSectionLeastOf(
                          family.layout,
                          K - 1 - j,
                        )!,
                    ),
                  },
          }),
    },
    knots: [...family.knots],
    values,
    // A cap's centre lies in the chart, whose `v` the twin negates.
    ...(family.tips === undefined
      ? {}
      : {
          tips: family.tips.map(
            (
              tip: IAutoMovieHumanConicLoft.ITip | null,
            ): IAutoMovieHumanConicLoft.ITip | null =>
              tip === null || tip.centre === undefined
                ? tip
                : { ...tip, centre: [tip.centre[0], -tip.centre[1]] },
          ) as [
            IAutoMovieHumanConicLoft.ITip | null,
            IAutoMovieHumanConicLoft.ITip | null,
          ],
        }),
    ...(family.pitch === undefined ? {} : { pitch: family.pitch }),
    ...(family.phase === undefined ? {} : { phase: family.phase }),
    ...(family.turn === undefined ? {} : { turn: family.turn }),
    ...(family.reliefs === undefined
      ? {}
      : {
          reliefs: family.reliefs.map(
            (relief: IAutoMovieLoftRelief): IAutoMovieLoftRelief => {
              const turn: number = relief.phases.end > 0 ? 2 * Math.PI : 0;
              function reverse(net: number[]): number[] {
                return net.map(
                  (_: number, i: number): number =>
                    net[
                      i -
                        (i % relief.columns) +
                        relief.columns -
                        1 -
                        (i % relief.columns)
                    ]!,
                );
              }
              return {
                ...relief,
                name: relief.name + ".mirror",
                phases: {
                  start: turn - relief.phases.end,
                  end: turn - relief.phases.start,
                },
                axis: flip(relief.axis),
                heights: reverse(relief.heights),
                ...(relief.shift === undefined
                  ? {}
                  : { shift: reverse(relief.shift) }),
                // The twin's phases run the other way, so its turning direction is the reflected one negated.
                ...(relief.turn === undefined
                  ? {}
                  : {
                      turn: flip(relief.turn).map(
                        (x: number): number => -x,
                      ) as [number, number, number],
                    }),
              };
            },
          ),
        }),
  };
}
