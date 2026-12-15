import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "./IHumanConicLoftResolver";
import { humanConicLoftAxis } from "./humanConicLoftAxis";
import { humanConicLoftPhaseCount } from "./humanConicLoftPhaseCount";
import { humanConicLoftResolver } from "./humanConicLoftResolver";
import { humanConicLoftSampled } from "./humanConicLoftSampled";

/**
 * Share of a cap's first section's size under which a coordinate keeps the
 * shared factor (`ITip.own`).
 */
const OWN_LEAST: number = 0.05;

/**
 * Knots of a cap between its end section and its tip, besides those two.
 * Where the tube's taper meets the cap's law the outlines' natural cubics
 * ripple, and the ripple falls by about 0.27 per knot; twelve leave 1e-7 of
 * it at the pole, where a section is small enough for any coordinate out of
 * proportion to break its chain.
 */
const CAP_KNOTS: number = 12;

/**
 * Bounds of a cap's taper `q` (`ITip`): below 1 the tip stands upright, and
 * at 0 the cap leaves a wall that still widens toward its tip level instead
 * of widening on. Allowed to widen on (to -0.5), the nose's cap swelled 14 %
 * past its bulb and the nostrils' cuts came out through its sides: a cap that
 * widens on extrapolates past the skin the wall was fitted to.
 */
const TAPER: { least: number; most: number } = { least: 0, most: 0.95 };

/**
 * When a station is added midway between two: the model's section there
 * stands off the mean of the two by more than `length` mm in a point's
 * coordinate or by more than `share` in a tangent's angle, rad, or a
 * shoulder. No interval is cut below `least` mm. At a tenth of these
 * tolerances nearly every interval was cut whatever spacing was asked for,
 * and the body's skin held 580,000 triangles at any setting.
 */
const REFINE: { length: number; share: number; least: number } = {
  length: 0.5,
  share: 0.05,
  least: 0.25,
};

/**
 * The engine's view part of a family.
 *
 * The engine reads a section as four guides on its box with conic pieces
 * between them. Those guide coordinates, touch offsets, piece points, tangent
 * angles and shoulders are not authored: at every requested station they are
 * resolved from the family's fields through
 * `AutoMovieHumanConicSection.resolve` and handed over as derived outlines
 * with one knot per station.
 *
 * @param family The authored definition.
 * @param stations Stations of the emitted layers and of the derived outlines,
 *   mm, increasing.
 * @param resolver The family's memoized section resolver; absent, a fresh one
 *   resolves every station on its own. A caller that builds the family more
 *   than once — the probe lofts and the final part of one leaf — passes one
 *   resolver so each shared station resolves once.
 */
export function humanConicLoftPart(
  family: IAutoMovieHumanConicLoft.IFamily,
  requested: number[],
  resolver?: IHumanConicLoftResolver,
): IAutoMovieViewPart {
  if (family.native !== undefined) return family.native.part(family, requested);
  const resolved: IHumanConicLoftResolver =
    resolver ?? humanConicLoftResolver(family);
  const [bottom, top]: [
    IAutoMovieHumanConicLoft.ITip | null,
    IAutoMovieHumanConicLoft.ITip | null,
  ] = family.tips ?? [null, null];

  // The fields own the stations between the caps; each cap starts on a station of its own.
  const owned: number[] = [
    ...(bottom === null ? [] : [bottom.from]),
    ...requested.filter(
      (s: number): boolean =>
        (bottom === null || s > bottom.from) &&
        (top === null || s < top.from),
    ),
    ...(top === null ? [] : [top.from]),
  ];

  // The engine reads every derived number between two stations by its own spline, not through the section model, so where the model's
  // section turns faster than that reading follows, the engine's chain loses an arc though the model's never does. Wherever the model's
  // section midway between two stations stands off the mean of their two by more than the tolerances, the midway station is added.
  type Section = {
    station: number;
    chain: IAutoMovieHumanConicSection.IChain;
  };
  function section(station: number): Section {
    return {
      station,
      chain: resolved.resolve(station),
    };
  }
  const sections: Section[] = [];
  function between(left: Section, right: Section): void {
    if (right.station - left.station <= 2 * REFINE.least) return;
    const middle = section((left.station + right.station) / 2);
    const { chain: low } = left;
    const { chain: mid } = middle;
    const { chain: high } = right;
    const off: boolean = mid.input.points.some(
      (p: AutoMovieVector2Tuple, k: number): boolean => {
        function turn(t: AutoMovieVector2Tuple): number {
          return Math.atan2(t[1], t[0]);
        }
        const swing: number =
          turn(high.input.tangents[k]!) - turn(low.input.tangents[k]!);
        const lean: number =
          turn(mid.input.tangents[k]!) -
          turn(low.input.tangents[k]!) -
          (swing - 2 * Math.PI * Math.round(swing / (2 * Math.PI))) / 2;
        return (
          Math.abs(
            p[0] - (low.input.points[k]![0] + high.input.points[k]![0]) / 2,
          ) > REFINE.length ||
          Math.abs(
            p[1] - (low.input.points[k]![1] + high.input.points[k]![1]) / 2,
          ) > REFINE.length ||
          Math.abs(lean - 2 * Math.PI * Math.round(lean / (2 * Math.PI))) >
            REFINE.share ||
          Math.abs(
            mid.input.shoulders[k]! -
              (low.input.shoulders[k]! + high.input.shoulders[k]!) / 2,
          ) > REFINE.share
        );
      },
    );
    if (!off) return;
    between(left, middle);
    sections.push(middle);
    between(middle, right);
  }
  for (const station of owned) {
    const current: Section = section(station);
    const previous: Section | undefined = sections.at(-1);
    if (previous !== undefined) between(previous, current);
    sections.push(current);
  }
  const stations: number[] = sections.map(({ station }) => station);
  const chains: IAutoMovieHumanConicSection.IChain[] = sections.map(
    ({ chain }) => chain,
  );
  const count: number = chains[0]!.input.points.length;
  const guides: number[] = chains[0]!.guides;
  if (guides.length !== 4)
    throw new Error(
      "the layout names " + guides.length + " engine guides instead of four",
    );

  function size(chain: IAutoMovieHumanConicSection.IChain): number {
    return chain.guides.reduce(
      (sum: number, g: number, q: number): number =>
        sum + Math.abs(chain.input.points[g]![q % 2]),
      0,
    );
  }
  // The cap's knots and its rings both stand at equal steps of the root of the distance to the tip, the engine's pole parameter.
  const capShares: number[] = Array.from(
    { length: CAP_KNOTS + 1 },
    (_: unknown, k: number): number => k / (CAP_KNOTS + 1),
  );
  const capParameters: number[] = capShares.map(
    (x: number): number => x * x,
  );

  // All outlines consume the same adjacent sections. The first difference
  // measures taper and the second measures bend in the cap's own length.
  function prepareCap(
    end: IAutoMovieHumanConicLoft.ITip,
    first: IAutoMovieHumanConicSection.IChain,
  ): ICap {
    const inward: number = Math.sign(end.from - end.tip);
    const length: number = Math.abs(end.from - end.tip);
    const one: IAutoMovieHumanConicSection.IChain = resolved.resolve(
      end.from + inward,
    );
    const two: IAutoMovieHumanConicSection.IChain | undefined =
      end.covered !== true || end.own === true
        ? resolved.resolve(end.from + 2 * inward)
        : undefined;
    const s0: number = size(first);
    const s1: number = size(one);
    const taper: number = Math.min(
      TAPER.most,
      Math.max(TAPER.least, (s1 / s0 - 1) * length),
    );
    const bend: number =
      end.covered === true
        ? 0
        : ((size(two!) - 2 * s1 + s0) / s0) * (end.from - end.tip) ** 2;
    const capStations: number[] = capParameters.map(
      (t: number): number => end.tip + (end.from - end.tip) * t,
    );
    return { end, length, one, two, s0, taper, bend, capStations };
  }
  const bottomCap: ICap | null =
    bottom === null ? null : prepareCap(bottom, chains[0]!);
  const topCap: ICap | null =
    top === null ? null : prepareCap(top, chains.at(-1)!);

  // A coordinate is zero at a tip; an angle or a shoulder keeps the cap's first section's value there. Each cap knot is that section scaled
  // by the tip's factor (`ITip`).
  // A coordinate along chart axis `along` gathers about the end's `centre` while it shrinks (`ITip.centre`).
  // With `own`, a coordinate that stands clear of its centre takes the taper and the bend of its own outline (`ITip.own`), from its values
  // one and two millimetres away from the tip.
  function cap(
    prepared: ICap,
    value: number,
    along: 0 | 1 | null,
    site: string,
    pick: (chain: IAutoMovieHumanConicSection.IChain) => number,
  ): IAutoMovieViewPart.IKnot[] {
    const { end, length, one, two, s0, taper, bend, capStations }: ICap =
      prepared;
    if (along === null) {
      const constantKnots: IAutoMovieViewPart.IKnot[] = new Array<
        IAutoMovieViewPart.IKnot
      >(capStations.length);
      for (let k: number = 0; k < capStations.length; ++k) {
        constantKnots[k] = {
          site: site + "." + k,
          station: capStations[k]!,
          value,
        };
      }
      return constantKnots;
    }
    const middle: number = end.centre?.[along] ?? 0;
    // The own end's next two section reads, or null where the end is not its own.
    const reads: number[] | null =
      end.own === true ? [pick(one), pick(two!)] : null;
    const [x1, x2]: (number | undefined)[] = reads ?? [];
    const x0: number = value;
    const own: boolean = reads !== null && Math.abs(x0) > OWN_LEAST * s0;
    const q: number = own
      ? Math.min(TAPER.most, Math.max(TAPER.least, (x1! / x0 - 1) * length))
      : taper;
    const c: number =
      end.covered === true
        ? 0
        : Math.max(
            0,
            (1 - q) ** 2 +
              (own ? ((x2! - 2 * x1! + x0) / x0) * length ** 2 : bend),
          );
    const b: number = 2 * q - 1 - 2 * c;
    const a: number = 1 - b - c;
    const knots: IAutoMovieViewPart.IKnot[] = new Array<
      IAutoMovieViewPart.IKnot
    >(capParameters.length);
    for (let k: number = 0; k < capParameters.length; ++k) {
      const t: number = capParameters[k]!;
      const g: number = Math.sqrt(t * (a + t * (b + t * c)));
      knots[k] = {
        site: site + "." + k,
        station: capStations[k]!,
        value: value * g + 2 * middle * g * (1 - g) ** 2,
      };
    }
    return knots;
  }

  // The cap's rings: without them the engine meshed a cap from its first section straight to its pole, a cone ending in a flat disc.
  function rings(end: IAutoMovieHumanConicLoft.ITip): number[] {
    return (
      end.rings === undefined
        ? capShares
        : Array.from(
            { length: end.rings + 1 },
            (_: unknown, k: number): number => k / (end.rings! + 1),
          )
    )
      .slice(1)
      .map((x: number): number => end.tip + (end.from - end.tip) * x * x);
  }
  function closing(
    pick: (chain: IAutoMovieHumanConicSection.IChain) => number,
    along: 0 | 1 | null,
  ): IAutoMovieViewPart.IOutline {
    return {
      knots: [
        ...(bottomCap === null
          ? []
          : cap(bottomCap, pick(chains[0]!), along, "tip.bottom", pick)),
        ...stations.map(
          (station: number, i: number): IAutoMovieViewPart.IKnot => ({
            site: "s" + i,
            station,
            value: pick(chains[i]!),
          }),
        ),
        ...(topCap === null
          ? []
          : cap(
              topCap,
              pick(chains.at(-1)!),
              along,
              "tip.top",
              pick,
            ).reverse()),
      ],
    };
  }
  function outline(
    pick: (chain: IAutoMovieHumanConicSection.IChain) => number,
    along: 0 | 1,
  ): IAutoMovieViewPart.IOutline {
    return closing(pick, along);
  }
  function share(
    pick: (chain: IAutoMovieHumanConicSection.IChain) => number,
  ): IAutoMovieViewPart.IOutline {
    return closing(pick, null);
  }
  function quarters<X>(
    make: (q: number) => X,
  ): IAutoMovieViewPart.IQuarters<X> {
    return [make(0), make(1), make(2), make(3)];
  }

  // A tangent angle is kept on one branch along the station so its outline never jumps by a turn.
  function angle(at: number): IAutoMovieViewPart.IOutline {
    let previous: number | null = null;
    return share((chain: IAutoMovieHumanConicSection.IChain): number => {
      let value: number = Math.atan2(
        chain.input.tangents[at]![1],
        chain.input.tangents[at]![0],
      );
      if (previous !== null)
        value += 2 * Math.PI * Math.round((previous - value) / (2 * Math.PI));
      previous = value;
      return value;
    });
  }
  function pieces(q: number): IAutoMovieViewPart.ISplit[] {
    const out: IAutoMovieViewPart.ISplit[] = [];
    for (
      let at: number = (guides[q]! + 1) % count;
      at !== guides[(q + 1) % 4]!;
      at = (at + 1) % count
    ) {
      const index: number = at;
      out.push({
        u: outline(
          (chain: IAutoMovieHumanConicSection.IChain): number =>
            chain.input.points[index]![0],
          0,
        ),
        v: outline(
          (chain: IAutoMovieHumanConicSection.IChain): number =>
            chain.input.points[index]![1],
          1,
        ),
        angle: angle(index),
        shoulder: share(
          (chain: IAutoMovieHumanConicSection.IChain): number =>
            chain.input.shoulders[index]!,
        ),
      });
    }
    return out;
  }
  function coordinate(
    q: number,
    axisIndex: 0 | 1,
  ): IAutoMovieViewPart.IOutline {
    return outline(
      (chain: IAutoMovieHumanConicSection.IChain): number =>
        chain.input.points[guides[q]!]![axisIndex],
      axisIndex,
    );
  }

  // Phases round the part: its widest section's girth, as the ellipse on its half extents (Ramanujan's perimeter), at `PHASE_MM` apart.
  let girth: number = -Infinity;
  for (let i: number = 0; i < chains.length; ++i) {
    const pts: readonly AutoMovieVector2Tuple[] = chains[i]!.input.points;
    let minU: number = Infinity;
    let maxU: number = -Infinity;
    let minV: number = Infinity;
    let maxV: number = -Infinity;
    for (let k: number = 0; k < pts.length; ++k) {
      const p: AutoMovieVector2Tuple = pts[k]!;
      const u: number = p[0];
      const v: number = p[1];
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const a: number = (maxU - minU) / 2;
    const b: number = (maxV - minV) / 2;
    const perimeter: number =
      Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    if (perimeter > girth) girth = perimeter;
  }

  // And no farther apart than the finest relief net's columns, as the layers are cut to its rows: a net shows only what the rings sample.
  const made: IAutoMovieViewPart = {
    name: family.name,
    axis: humanConicLoftAxis(family),
    stations: [
      ...(bottom === null ? [] : [bottom.tip, ...rings(bottom)]),
      ...stations,
      ...(top === null ? [] : [...rings(top).reverse(), top.tip]),
    ],
    ...(bottom === null && top === null
      ? {}
      : {
          pole:
            bottom === null
              ? ("top" as const)
              : top === null
                ? ("bottom" as const)
                : ("both" as const),
        }),
    front: { positive: coordinate(0, 0), negative: coordinate(2, 0) },
    side: { positive: coordinate(1, 1), negative: coordinate(3, 1) },
    fullness: {
      kind: "top",
      shoulders: quarters(
        (q: number): IAutoMovieViewPart.IOutline =>
          share(
            (chain: IAutoMovieHumanConicSection.IChain): number =>
              chain.input.shoulders[guides[q]!]!,
          ),
      ),
      touch: quarters(
        (q: number): IAutoMovieViewPart.IOutline =>
          coordinate(q, q % 2 === 0 ? 1 : 0),
      ),
      pieces: quarters(pieces),
    },
    order: 32,
    samples: humanConicLoftPhaseCount(family, girth),
    ...(family.reliefs === undefined || family.reliefs.length === 0
      ? {}
      : { reliefs: family.reliefs }),
  };
  return humanConicLoftSampled(family, made, stations);
}

/**
 * A closed end's cap read from its next sections: the end, its length, the
 * section one and two millimetres inward (two absent where a covered end
 * does not own its read), the end section's size, and the taper and bend
 * measured in the cap's own length.
 */
interface ICap {
  end: IAutoMovieHumanConicLoft.ITip;
  length: number;
  one: IAutoMovieHumanConicSection.IChain;
  two: IAutoMovieHumanConicSection.IChain | undefined;
  s0: number;
  taper: number;
  bend: number;
  capStations: number[];
}
