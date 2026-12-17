import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanFootSource,
  IAutoMovieHumanFootToeSources,
  IAutoMovieHumanSiteControls,
  IAutoMovieHumanToeVertical,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanFootConnectionChord } from "../../foot/foot-connection/humanFootConnectionChord";
import { HUMAN_FOOT_PLACES_TOES } from "../../foot/foot-places/HUMAN_FOOT_PLACES_TOES";
import { HUMAN_FOOT_PRIOR_CASCADE_FOOT } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_CASCADE_FOOT";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootSourceAt } from "../../foot/foot-source/humanFootSourceAt";
import { humanFootSourceFromControls } from "../../foot/foot-source/humanFootSourceFromControls";
import { humanDigitInterimWalk } from "../digit-interim/humanDigitInterimWalk";
import { HUMAN_FOOT_TOE_GAP } from "../foot-toe-spacing/HUMAN_FOOT_TOE_GAP";
import { humanToeVerticalCreate } from "../toe-vertical/humanToeVerticalCreate";
import type { IToeLine } from "./IToeLine";
import { humanFootToeSourcesNames } from "./humanFootToeSourcesNames";

/**
 * Generate skin attachments from the identical actual foot input, without a
 * second placement or support solve.
 */
export function humanFootToeSourcesCreate(
  foot: IAutoMovieHumanFootPart.IInput,
  controls: IAutoMovieHumanSiteControls.IOutput,
): IAutoMovieHumanFootToeSources.ICandidate[] {
  const region:
    | NonNullable<IAutoMovieHumanFootPart.IInput["metatarsal"]>
    | undefined = foot.metatarsal;
  if (region === undefined)
    throw new Error(
      "Toe attachments need the defining foot's metatarsal supports",
    );
  const sign: number = foot.side === "left" ? 1 : -1;
  const lateral: AutoMovieVector3Tuple = [
    -sign * foot.along[2],
    0,
    sign * foot.along[0],
  ];
  const L: number = foot.length;
  const partNames: readonly string[] = humanFootToeSourcesNames(foot.side);

  // A maximum of population means need not equal the mean's unit maximum.

  // Treat this retained pattern as relative toe lengths, then let public

  // heel-to-longest-toe length own its actual longitudinal support.
  const longest: number = Math.max(
    ...HUMAN_FOOT_PLACES_TOES.map(
      (tip: { tip: number }): number => tip.tip,
    ),
  );
  const transverse: number = region.transverseScale;
  const owner: IAutoMovieHumanFootSource.ISource =
    humanFootSourceFromControls(controls);
  const cascade: readonly number[] = HUMAN_FOOT_PRIOR_PRIOR.cascade;
  const stations: number[] = [
    region.span[1],
    region.span[1] + (cascade[0]! * L) / HUMAN_FOOT_PRIOR_CASCADE_FOOT,
  ];
  for (const drop of cascade.slice(1))
    stations.push(
      stations.at(-1)! - (drop * L) / HUMAN_FOOT_PRIOR_CASCADE_FOOT,
    );
  // Scale the gap with the transverse chart, including the unit pass
  // used to calibrate metatarsal breadth.
  const clearance: number = (HUMAN_FOOT_TOE_GAP / L) * transverse;
  const lines: IToeLine[] = [];
  const toes: IAutoMovieHumanFootToeSources.ICandidate[] = HUMAN_FOOT_PLACES_TOES.map(
    (
      t: { tip: number; across: number },
      k: number,
    ): IAutoMovieHumanFootToeSources.ICandidate => {
      const gaps: number[] = [
        k > 0
          ? t.across - HUMAN_FOOT_PLACES_TOES[k - 1]!.across
          : null,
        k + 1 < HUMAN_FOOT_PLACES_TOES.length
          ? HUMAN_FOOT_PLACES_TOES[k + 1]!.across - t.across
          : null,
      ].filter((g: number | null): g is number => g !== null);
      const gap: number =
        gaps.reduce((a: number, g: number): number => a + Math.abs(g), 0) /
        gaps.length;
      const breadth: number = gap * transverse;
      const terminal: number = t.tip / longest;

      // The original toe pattern is normalized by L. Apply the retained
      // individual aspect before the group's across-only kappa, so changing

      // public B does not move the floor, cap stations or the Y family.

      // This is a source choice, not a recovered individual measurement.
      const distalDepth: number =
        HUMAN_FOOT_PRIOR_PRIOR.toes[k]!.depth * gap * L;
      const height: number = distalDepth / 2;
      function at(along: number, across: number): AutoMovieVector3Tuple {
        return [
          foot.heel[0] + foot.along[0] * along + lateral[0] * across,
          height,
          foot.heel[2] + foot.along[2] * along + lateral[2] * across,
        ];
      }
      const rootAcross: number =
        -region.supports.medial +
        HUMAN_FOOT_PRIOR_PRIOR.toes[k]!.head *
          (region.supports.lateral + region.supports.medial);
      // The head prior uses group supports. Fit its width to this actual
      // section before projecting the shaft back into the foot.
      const section: IAutoMovieHumanFootSource.IStation =
        humanFootSourceAt(owner, stations[k]!);
      const medial: number = -sign * section.phase(sign * Math.PI / 2).p[1];
      const outer: number = -sign * section.phase(-sign * Math.PI / 2).p[1];
      if (!(outer - medial >= breadth))
        throw new Error(`The ${foot.side} toe ${k + 1} exceeds its foot section`);
      const base: number = Math.max(
        medial + breadth / 2, Math.min(rootAcross, outer - breadth / 2),
      );
      const end: number = terminal * L;
      const distal: number = t.across * transverse;
      const root: AutoMovieVector3Tuple = at(stations[k]!, base);
      const apex: AutoMovieVector3Tuple = at(end, distal);

      // The observed foot-along chart owns the cap reach as well as width.

      // An oblique centreline's arclength would re-interpret that chart.
      const span: number = end - stations[k]!;
      if (span <= distalDepth / 2)
        throw new Error(
          `The ${foot.side} toe ${k + 1} has no shaft before its distal cap`,
        );
      const tip: AutoMovieVector3Tuple = [
        apex[0] - ((apex[0] - root[0]) * distalDepth) / (2 * span),
        height,
        apex[2] - ((apex[2] - root[2]) * distalDepth) / (2 * span),
      ];
      const mid: AutoMovieVector3Tuple = [
        (root[0] + tip[0]) / 2,
        height,
        (root[2] + tip[2]) / 2,
      ];
      const inside: AutoMovieVector3Tuple = [
        root[0] - (mid[0] - root[0]) / 2,
        height,
        root[2] - (mid[2] - root[2]) / 2,
      ];
      const insideAlong: number = stations[k]! - (span - distalDepth / 2) / 4;
      const turn: number = (distal - base) / span;
      lines.push({
        start: insideAlong,
        end,
        breadth,
        at: (s: number): number => distal + (s - end) * turn,
      });
      const sourceStations: number[] = [
        0,
        stations[k]! - insideAlong,
        (stations[k]! + end - distalDepth / 2) / 2 - insideAlong,
        end - distalDepth / 2 - insideAlong,
        end - insideAlong,
      ];
      function acrossAt(
        point: AutoMovieVector3Tuple,
        station: number,
      ): number {
        const parent: ReturnType<IAutoMovieViewPart["axis"]["at"]> = (
          owner.axis ?? owner.part.axis
        ).at(station);
        return point.reduce(
          (sum: number, value: number, coordinate: number): number =>
            sum +
            (value - parent.origin[coordinate]!) * parent.v[coordinate]!,
          0,
        );
      }
      const rootChart: number = acrossAt(root, stations[k]!);
      const hiddenChart: number = acrossAt(inside, insideAlong);
      const slope: number = (rootChart - hiddenChart) / sourceStations[1]!;
      const rootChord: IAutoMovieHumanFootConnection.IChord =
        humanFootConnectionChord(
          owner,
          stations[k]!,
          rootChart,
          slope,
          section,
        );
      const hiddenChord: IAutoMovieHumanFootConnection.IChord =
        humanFootConnectionChord(
          owner,
          insideAlong,
          hiddenChart,
          slope,
        );
      if (rootChord.depth <= 0 || distalDepth <= 0)
        throw new Error(
          `The ${foot.side} toe ${k + 1} needs positive actual parent and distal depths`,
        );
      // ESTIMATE for a buried root. Reserve half the local chord depth
      // for the surrounding foot. Matching both wall jets here would
      // make the two surfaces tangent instead of crossing at the dome.
      const reach: number = 0.5;
      const vertical: IAutoMovieHumanToeVertical.ISource =
        humanToeVerticalCreate(
          sourceStations,
          rootChord,
          hiddenChord,
          distalDepth,
          reach,
        );
      [inside, root, mid, tip, apex].forEach(
        (point: AutoMovieVector3Tuple, index: number): void => {
          point[1] = vertical.at(sourceStations[index]!)[0];
        },
      );
      function law(depth: number): IAutoMovieHumanDigitWalk.ISiteLaw {
        return {
          breadth,
          depth,
          dorsal: 0.5,
          shoulder: Math.SQRT2 - 1,
        };
      }
      // ESTIMATE for the web. Keep the proximal shaft inside the central
      // square of the circular width envelope until it leaves the dome.
      const near: IAutoMovieHumanDigitWalk.ISiteLaw = {
        ...law(rootChord.depth * reach),
        breadth: breadth * Math.SQRT1_2,
      };
      const far: IAutoMovieHumanDigitWalk.ISiteLaw = law(distalDepth);
      const profiles: IAutoMovieHumanDigitWalk.IInput =
        humanDigitInterimWalk(
          partNames[k]!,
          [inside, root, mid, tip],
          [0, 1, 0],
          near,
          far,
        );
      return {
        root,
        apex,
        clearance,
        part: {
          name: profiles.name,
          centres: profiles.centres,
          apex,
          along: foot.along,
          height,
          vertical,
          law: (site: string): IAutoMovieHumanDigitWalk.ISiteLaw =>
            site === "shaft 1" ? near : profiles.law(site),
          ranges: undefined,
          order: profiles.order,
          gap: profiles.gap,
        },
      };
    },
  );

  const spans: ((s: number) => number)[] = lines.slice(1).map((
    right: IToeLine,
    index: number,
  ) => {
    const left: IToeLine = lines[index]!;
    const start: number = Math.max(left.start, right.start);
    const end: number = Math.min(left.end, right.end);
    const total: number = left.breadth + right.breadth;
    // Both axes are affine on the same foot-along clock. Split the
    // available strip in the original width ratio. Beyond the shared
    // interval retain the endpoint allowance up to the rounded cap.
    function share(s: number): number {
      return (right.at(s) - left.at(s) - clearance) / total;
    }
    const a: number = share(start);
    const b: number = share(end);
    if (!(end > start && a > 0 && b > 0))
      throw new Error(`The ${foot.side} toe axes cannot share web ${index + 1}`);
    const slope: number = (b - a) / (end - start);
    return (s: number): number =>
      a + (Math.max(start, Math.min(end, s)) - start) * slope;
  });
  return toes.map((
    toe: IAutoMovieHumanFootToeSources.ICandidate,
    index: number,
  ): IAutoMovieHumanFootToeSources.ICandidate => {
    const line: IToeLine = lines[index]!;
    // The section's +v side points medially on the left foot.
    const positive: ((s: number) => number) | undefined = spans[sign > 0 ? index - 1 : index];
    const negative: ((s: number) => number) | undefined = spans[sign > 0 ? index : index - 1];
    return {
      ...toe,
      part: {
        ...toe.part,
        across: (station: number, half: number): [number, number] => {
          const s: number = line.start + station;
          return [
            positive === undefined ? half : Math.min(half, positive(s) * line.breadth),
            negative === undefined ? -half : -Math.min(half, negative(s) * line.breadth),
          ];
        },
      },
    };
  });
}
