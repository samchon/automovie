import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewPart,
  IAutoMovieViewPartTop,
} from "@automovie/interface";

/**
 * Reflect a lofted part across the median plane `z = 0`, as the part of the
 * family's twin (`humanConicLoftMirror`) without re-running the build.
 *
 * The reflection keeps the section's `u` and negates its `v`, and the twin's
 * chain travels the other way round, its anchors the original's in reverse
 * order from the first. On the part that reads as: the front outlines keep
 * their values; the side outlines swap sides with their values negated; the
 * quarters run in reverse, the pieces inside each quarter reverse too, and a
 * piece's shoulder is the next piece's — the arc after the twin's anchor is
 * the arc before the original's — wrapping to the quarter's own shoulder at
 * the seam. A tangent angle `t` becomes `pi - t`, kept on one branch along
 * the stations exactly as the part's own angle rule does; the shoulder and
 * `u` outlines keep their values and the `v` outlines negate theirs. The
 * phases mirror to `2 pi - phi` re-sorted, the stations and the samples count
 * are unchanged, each relief keeps its stations and heights with the negated
 * phase window, the reflected axis and its columns reversed, and the axis
 * reads the reflected frame `(Ro, Ru, -Rv)`.
 *
 * Harness classification behind this transform, measured as the largest ULP
 * distance between `reflect(part(family))` and `part(mirror(family))` over
 * every outline knot, station, phase and axis frame component, per mirrored
 * family (run on the placed F1 families at their consumed scopes, stations
 * `family.knots`; harness not committed). Every mirrored production family
 * measured APPROX, so this transform replaces no production build:
 *
 * | family | verdict | max ULP | dominant category |
 * | --- | --- | ---: | --- |
 * | arm | APPROX | 92586 | phases |
 * | hand | APPROX | 29993 | phases |
 * | leg | APPROX | 1049 | phases |
 * | ear | APPROX | 3182 | phases |
 * | breast | APPROX | 6 | piece tangent angles |
 * | nostril hollow | APPROX | 12 | front outline |
 * | finger.thumb | APPROX | 2279 | phases |
 * | finger.index | APPROX | 73392 | phases |
 * | finger.middle | APPROX | 26423 | phases |
 * | finger.ring | APPROX | 8300 | phases |
 * | finger.pinky | APPROX | 8769 | phases |
 * | toe.big | APPROX | 1535 | phases |
 * | toe.index | APPROX | 5186 | phases |
 * | toe.middle | APPROX | 2972 | phases |
 * | toe.ring | APPROX | 13863 | phases |
 * | toe.little | APPROX | 4182 | phases |
 *
 * Stations, reliefs and the axis frames reproduced bit for bit on every
 * family. Three independent rounding walls keep the rest approximate: the
 * turn-spacing integral accumulates in increasing twin phase where the
 * original's ran the other way (phases); a cap's taper sums the four guide
 * magnitudes in quarter order, which the twin's guide reversal permutes
 * (cap knots, growing toward the tip); and atan2's last bit does not
 * commute with `pi - theta` (tangent angles, a few ULP). On a synthetic
 * tube none of these walls stands — no turn, or open ends, or `v`
 * extremes mirrored in magnitude — the reflection reproduces the twin's
 * build bit for bit (`humanConicLoftPartReflect.test.ts` proves both
 * cases), which certifies the transform itself.
 *
 * @param part The positive side's part.
 * @param name The twin part's chain name.
 */
export function humanConicLoftPartReflect(
  part: IAutoMovieViewPart,
  name: string,
): IAutoMovieViewPart {
  type IOutline = IAutoMovieViewPart.IOutline;
  type IKnot = IAutoMovieViewPart.IKnot;
  type ISplit = IAutoMovieViewPart.ISplit;

  function flip(v: readonly number[]): AutoMovieVector3Tuple {
    return [v[0]!, v[1]!, -v[2]!];
  }
  function frame(
    source: IAutoMovieLoftSectionFrame,
  ): IAutoMovieLoftSectionFrame {
    return {
      origin: flip(source.origin),
      u: flip(source.u),
      v: [-source.v[0]!, -source.v[1]!, source.v[2]!],
    };
  }
  const axis: IAutoMovieViewAxis.IAxis = {
    at: (station: number): IAutoMovieLoftSectionFrame =>
      frame(part.axis.at(station)),
    ...(part.axis.jet === undefined
      ? {}
      : {
          jet: (
            station: number,
            parameter?: Parameters<
              NonNullable<IAutoMovieViewAxis.IAxis["jet"]>
            >[1],
          ): IAutoMovieViewAxisJet.IJet | null => {
            const jet: IAutoMovieViewAxisJet.IJet | null = part.axis.jet!(
              station,
              parameter,
            );
            if (jet === null) return null;
            return {
              value: frame(jet.value),
              first: frame(jet.first),
              second: frame(jet.second),
            };
          },
        }),
  };

  // Negating for the reflection normalizes zero signs: the twin resolves
  // its zeros through additions that read -0 as +0, where a plain negation
  // would keep them negative (`humanConicLoftMirror` normalizes likewise).
  function flipSign(x: number): number {
    return x === 0 ? 0 : -x;
  }
  function knot(
    source: IKnot,
    value: (x: number) => number,
    jet: (x: number) => number,
  ): IKnot {
    return {
      site: source.site,
      station: source.station,
      value: value(source.value),
      ...(source.jet === undefined
        ? {}
        : {
            jet: {
              first:
                source.jet.first === null ? null : jet(source.jet.first),
              second:
                source.jet.second === null ? null : jet(source.jet.second),
            },
          }),
    };
  }
  function identity(x: number): number {
    return x;
  }
  function outline(
    source: IOutline,
    value: (x: number) => number,
    jet: (x: number) => number,
  ): IOutline {
    return {
      knots: source.knots.map((k: IKnot): IKnot => knot(k, value, jet)),
      ...(source.parameter === undefined
        ? {}
        : { parameter: source.parameter }),
      ...(source.range === undefined ? {} : { range: source.range }),
    };
  }
  function kept(source: IOutline): IOutline {
    return outline(source, identity, identity);
  }
  function negated(source: IOutline): IOutline {
    return outline(source, flipSign, flipSign);
  }
  // A forward tangent angle theta becomes pi - theta; keep it on one branch
  // along the knots as the part's own angle rule does. The first knot is the
  // twin's raw reading, folded back onto atan2's branch: pi - theta leaves
  // the negative thetas above pi, one turn over where the twin's resolution
  // reads them.
  function angled(source: IOutline): IOutline {
    let previous: number | null = null;
    return {
      knots: source.knots.map((k: IKnot): IKnot => {
        let value: number = Math.PI - k.value;
        if (previous === null) {
          if (value > Math.PI) value -= 2 * Math.PI;
        } else
          value += 2 * Math.PI * Math.round((previous - value) / (2 * Math.PI));
        previous = value;
        return knot(k, (): number => value, flipSign);
      }),
      ...(source.parameter === undefined
        ? {}
        : { parameter: source.parameter }),
      ...(source.range === undefined ? {} : { range: source.range }),
    };
  }

  if (part.fullness.kind !== "top")
    throw new Error(
      "reflect: only top fullness parts are reflected, got " +
        part.fullness.kind,
    );
  const fullness: IAutoMovieViewPartTop = part.fullness;
  if (fullness.touch === undefined || fullness.pieces === undefined)
    throw new Error("reflect: the part carries no quarter touch or pieces");
  // The twin's anchors are the original's in reverse order from the first,
  // so the twin's quarter `q`, from its guide `q` to `q + 1`, is the
  // original's quarter `3 - q` run backwards. A piece carries the shoulder
  // of the arc starting at it; travelled the other way that arc ends at the
  // piece, so each twin piece takes the shoulder one piece earlier in the
  // original's order — the quarter's own shoulder outline at the seam, where
  // that arc starts at the original's guide. Symmetrically the twin's
  // quarter-level shoulder, the arc after its guide, is the original
  // quarter's last arc: its last piece's shoulder, or the quarter shoulder
  // itself where the quarter has no pieces.
  function lastShoulder(x: number): IOutline {
    const quarter: ISplit[] = fullness.pieces![x]!;
    return quarter.length === 0
      ? fullness.shoulders[x]!
      : quarter[quarter.length - 1]!.shoulder;
  }
  function pieces(q: number): ISplit[] {
    const x: number = (3 - q + 4) % 4;
    const source: ISplit[] = fullness.pieces![x]!;
    const n: number = source.length;
    return source.map((_: ISplit, i: number): ISplit => {
      const piece: ISplit = source[n - 1 - i]!;
      return {
        u: kept(piece.u),
        v: negated(piece.v),
        angle: angled(piece.angle),
        shoulder:
          i + 1 < n
            ? kept(source[n - 2 - i]!.shoulder)
            : kept(fullness.shoulders[x]!),
      };
    });
  }

  function relief(reflected: IAutoMovieLoftRelief): IAutoMovieLoftRelief {
    const turn: number = reflected.phases.end > 0 ? 2 * Math.PI : 0;
    function reverse(net: number[]): number[] {
      return net.map(
        (_: number, i: number): number =>
          net[
            i -
              (i % reflected.columns) +
              reflected.columns -
              1 -
              (i % reflected.columns)
          ]!,
      );
    }
    return {
      ...reflected,
      name: reflected.name + ".mirror",
      phases: {
        start: turn - reflected.phases.end,
        end: turn - reflected.phases.start,
      },
      axis: flip(reflected.axis),
      heights: reverse(reflected.heights),
      ...(reflected.shift === undefined
        ? {}
        : { shift: reverse(reflected.shift) }),
      // The twin's phases run the other way, so its turning direction is the reflected one negated.
      ...(reflected.turn === undefined
        ? {}
        : {
            turn: flip(reflected.turn).map(
              (x: number): number => -x,
            ) as [number, number, number],
          }),
    };
  }

  return {
    name,
    axis,
    stations: [...part.stations],
    ...(part.pole === undefined ? {} : { pole: part.pole }),
    front: {
      positive: kept(part.front.positive),
      negative: kept(part.front.negative),
    },
    side: {
      positive: negated(part.side.negative),
      negative: negated(part.side.positive),
    },
    fullness: {
      kind: "top",
      shoulders: [0, 1, 2, 3].map(
        (q: number): IOutline => kept(lastShoulder((3 - q + 4) % 4)),
      ) as IAutoMovieViewPart.IQuarters<IOutline>,
      touch: [
        negated(fullness.touch![0]!),
        kept(fullness.touch![3]!),
        negated(fullness.touch![2]!),
        kept(fullness.touch![1]!),
      ] as IAutoMovieViewPart.IQuarters<IOutline>,
      pieces: [0, 1, 2, 3].map(pieces) as IAutoMovieViewPart.IQuarters<
        ISplit[]
      >,
    },
    order: part.order,
    samples: part.samples,
    ...(part.phases === undefined
      ? {}
      : {
          phases: part.phases
            .map((phi: number): number => (2 * Math.PI - phi) % (2 * Math.PI))
            .sort((a: number, b: number): number => a - b),
        }),
    ...(part.reliefs === undefined
      ? {}
      : { reliefs: part.reliefs.map(relief) }),
  };
}
