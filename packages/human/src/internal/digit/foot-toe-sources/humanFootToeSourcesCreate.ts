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
import { humanFootSourceFromControls } from "../../foot/foot-source/humanFootSourceFromControls";
import { humanDigitInterimWalk } from "../digit-interim/humanDigitInterimWalk";
import { humanToeVerticalCreate } from "../toe-vertical/humanToeVerticalCreate";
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
  return HUMAN_FOOT_PLACES_TOES.map(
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
      const root: AutoMovieVector3Tuple = at(stations[k]!, rootAcross);
      const apex: AutoMovieVector3Tuple = at(
        terminal * L,
        t.across * transverse,
      );

      // The observed foot-along chart owns the cap reach as well as width.

      // An oblique centreline's arclength would re-interpret that chart.
      const span: number = terminal * L - stations[k]!;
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
      const sourceStations: number[] = [
        0,
        stations[k]! - insideAlong,
        (stations[k]! + terminal * L - distalDepth / 2) / 2 - insideAlong,
        terminal * L - distalDepth / 2 - insideAlong,
        terminal * L - insideAlong,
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
      const vertical: IAutoMovieHumanToeVertical.ISource =
        humanToeVerticalCreate(
          sourceStations,
          rootChord,
          hiddenChord,
          distalDepth,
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
      const near: IAutoMovieHumanDigitWalk.ISiteLaw = law(rootChord.depth);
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
        part: {
          name: profiles.name,
          centres: profiles.centres,
          apex,
          along: foot.along,
          height,
          vertical,
          law: profiles.law,
          ranges: undefined,
          order: profiles.order,
          gap: profiles.gap,
        },
      };
    },
  );
}
