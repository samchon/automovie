import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootInterim,
  IAutoMovieHumanFootSource,
  IAutoMovieHumanFootToeSources,
  IAutoMovieHumanLegSourceFamily,
  IAutoMovieHumanLegSources,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanSiteControls,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { AutoMovieHumanSiteViewPart } from "../../../generation/anatomy/AutoMovieHumanSiteViewPart";
import { humanLegSitesAnkle } from "../../calibration/leg-sites/humanLegSitesAnkle";
import { humanToePartDefine } from "../../digit/toe-part/humanToePartDefine";
import { humanFootInterimPrepare } from "../../foot/foot-interim/humanFootInterimPrepare";
import { HUMAN_TRUNK_ROWS_MAX_GAP } from "../../trunk/trunk-rows/HUMAN_TRUNK_ROWS_MAX_GAP";
import { humanLegLawsOf } from "../leg-laws/humanLegLawsOf";
import { humanLegSourceFamilyCreate } from "../leg-source-family/humanLegSourceFamilyCreate";

/** Prepare this side without an arm, head, trunk source or complete skeleton. */
export function humanLegSourcesCreate(
  input: IAutoMovieHumanLegSources.IInput,
): IAutoMovieHumanLegSources.IOutput {
  const side: IAutoMovieHumanLegSources.IInput["side"] = input.side;
  const measures: IAutoMovieHumanBodyMeasures = input.measures;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = input.diagnostics;
  const { hip, knee, ankle }: IAutoMovieHumanLimbRest.ILeg = input.rest;
  const legLaw: IAutoMovieHumanLegWalk.ILaw = humanLegLawsOf(
    measures,
    input.scale,
    knee[1],
    ankle[1],
    humanLegSitesAnkle(ankle[1]),
    input.crotch,
    side,
  );
  const legSource: IAutoMovieHumanLegSourceFamily.IOutput =
    humanLegSourceFamilyCreate({
      name: `leg.${side}`,
      bones: { hip, knee, ankle },
      law: legLaw,
      gap: HUMAN_TRUNK_ROWS_MAX_GAP,
      complete: input.completeLeg,
    });

  const foot: () => IAutoMovieHumanFootInterim.IPrepared =
    AutoMovieHumanSiteViewPart.lazy(
      (): IAutoMovieHumanFootInterim.IPrepared => {
        const prepared: IAutoMovieHumanFootInterim.IPrepared =
          humanFootInterimPrepare(
            side,
            input.feet[side],
            ankle,
            legSource.ankle(),
            measures,
            input.scale,
          );
        diagnostics.push(...prepared.diagnostics);
        return prepared;
      },
      (): IAutoMovieHumanFootSource.IRegion | undefined =>
        legSource.ankle().source.region,
    );

  const toes: () => IAutoMovieHumanBodyLane.IToe[] =
    AutoMovieHumanSiteViewPart.lazy(
      (): IAutoMovieHumanBodyLane.IToe[] =>
        foot().toes.map(
          (
            source: IAutoMovieHumanFootToeSources.ICandidate,
          ): IAutoMovieHumanBodyLane.IToe => {
            // Split the reserved space on each side of the shaft between
            // its own blend and the neighbouring web, in millimetres.
            const web: number =
              (source.part.law("end").breadth -
                source.part.law("base").breadth) / 4;
            return {
              type: "toe",
              toe: source.part,
              definition: humanToePartDefine(source.part),
              fold: {
                // Short toes may emerge beyond the shaft midpoint.
                search: { phi: 0, from: 0, to: 1 },
                radius: web,
                // Each fold can reach halfway into the shared clearance.
                // A wider rail can enter the neighbouring toe's trim.
                cap: Math.min(web, source.clearance / 2),
              },
            };
          },
        ),
      (): IAutoMovieHumanSiteControls.IOutput => foot().controls,
    );

  return {
    leg: legSource,
    bones: { hip, knee, ankle },
    law: legLaw,
    foot: (): IAutoMovieHumanBodyLane.ISide["foot"] => foot().foot,
    definition: (): IAutoMovieHumanSourceDefinition => foot().definition(),
    toes,
  };
}
