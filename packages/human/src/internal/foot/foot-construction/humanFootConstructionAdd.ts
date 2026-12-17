import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanBranchSplit,
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootPrior,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanFootWebLine,
  IAutoMovieHumanFootWebRing,
  IAutoMovieHumanNailWindow,
  IAutoMovieHumanPair,
  IAutoMovieHumanSurfacePole,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanFootToeAxes } from "../../digit/foot-toe-chain/humanFootToeAxes";
import { humanFootToeChainNail } from "../../digit/foot-toe-chain/humanFootToeChainNail";
import { humanFootToeChainOf } from "../../digit/foot-toe-chain/humanFootToeChainOf";
import { humanFootToeSpanOf } from "../../digit/foot-toe-span/humanFootToeSpanOf";
import type { IHumanRayPlates } from "../../limbs/nails/IHumanRayPlates";
import { humanFootBodyChainOf } from "../foot-body-chain/humanFootBodyChainOf";
import { humanFootBodyOf } from "../foot-body/humanFootBodyOf";
import { humanFootBonesOf } from "../foot-bones/humanFootBonesOf";
import { humanFootCrestForefootPrepareDepth } from "../foot-crest-forefoot/humanFootCrestForefootPrepareDepth";
import { HUMAN_FOOT_GEOMETRY_TWO_PI } from "../foot-geometry/HUMAN_FOOT_GEOMETRY_TWO_PI";
import { humanFootGeometrySided } from "../foot-geometry/humanFootGeometrySided";
import { humanFootKnotsGuides } from "../foot-knots/humanFootKnotsGuides";
import { humanFootMalleolusOf } from "../foot-malleolus/humanFootMalleolusOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootReflectionArcs } from "../foot-reflection/humanFootReflectionArcs";
import { humanFootWebLineOf } from "../foot-web-line/humanFootWebLineOf";
import { humanFootWebRingOf } from "../foot-web-ring/humanFootWebRingOf";

/** Calibration with both feet, their events and their poles added. */
export function humanFootConstructionAdd(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanFootConstruction.IInputs,
  nails?: Partial<IAutoMovieHumanPair<IHumanRayPlates>>,
): IAutoMovieHumanBodyCalibration {
  const feet: IFoot[] = (["left", "right"] as const).map(
    (side: "left" | "right"): IFoot =>
      foot(inputs[side], side, calibration.diagnostics ?? [], nails?.[side]),
  );
  return {
    ...calibration,
    chains: [
      ...calibration.chains,
      ...feet.flatMap((f: IFoot): IAutoMovieLoftChain[] => f.chains),
    ],
    events: [
      ...calibration.events,
      ...feet.flatMap((f: IFoot): IAutoMovieHumanBranchEvent[] => f.events),
    ],
    poles: [
      ...calibration.poles,
      ...feet.flatMap((f: IFoot): IAutoMovieHumanSurfacePole[] => f.poles),
    ],
    nails: [
      ...(calibration.nails ?? []),
      ...feet.flatMap((f: IFoot): IAutoMovieHumanNailWindow[] => f.nails),
    ],
  };
}

/**
 * One side's chains, events and poles.
 */
interface IFoot {
  chains: IAutoMovieLoftChain[];
  events: IAutoMovieHumanBranchEvent[];
  poles: IAutoMovieHumanSurfacePole[];
  nails: IAutoMovieHumanNailWindow[];
}

/**
 * One side's foot: the left construction with this side's dimensions, reflected.
 * Parameter d: The side's dimensions.
 * Parameter side: Which side.
 * Parameter diagnostics: The list a degraded piece records into.
 */
function foot(
  d: IAutoMovieHumanFootFrame.IDimensions,
  side: "left" | "right",
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  nails?: IHumanRayPlates,
): IFoot {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const centres: IAutoMovieHumanFootBones.ICentres =
    humanFootBonesOf(d, 1);
  const k: IAutoMovieHumanFootFrame.IFrame = centres.frame;
  const line: IAutoMovieHumanFootWebLine.IWebLine =
    humanFootWebLineOf({
      frame: k,
      depth: humanFootCrestForefootPrepareDepth(),
    });
  const guides: IAutoMovieHumanFootBody.IGuides =
    humanFootKnotsGuides(k, line);
  const body: IAutoMovieHumanFootBody.IBody = humanFootBodyOf({
    frame: k,
    line,
    guides,
    diagnostics,
    producer: `foot.${side}`,
  });
  const web: IAutoMovieHumanFootWebRing.IWebRing =
    humanFootWebRingOf(k, body);
  const toes: IAutoMovieHumanFootToeSpan.IToe[] =
    HUMAN_FOOT_PRIOR_PRIOR.toes.map(
      (
        _: IAutoMovieHumanFootPrior.IToe,
        i: number,
      ): IAutoMovieHumanFootToeSpan.IToe =>
        humanFootToeSpanOf(
          { frame: k, lines: centres.lines, index: i },
          nails?.[i],
        ),
    );
  const axes: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][] =
    toes.map(humanFootToeAxes);
  function name(n: string): string {
    return n.replace("{side}", side);
  }
  const splits: IAutoMovieHumanBranchSplit[] =
    HUMAN_FOOT_PRIOR_PRIOR.toes.map(
      (
        t: IAutoMovieHumanFootPrior.IToe,
        i: number,
      ): IAutoMovieHumanBranchSplit => ({
        child: name(t.name),
        arcs: humanFootReflectionArcs(web.arcs[i]!, sign),
      }),
    );
  return {
    chains: [
      humanFootBodyChainOf(body, name("foot.{side}"), sign, [
        humanFootMalleolusOf("lateral", k, body, sign, side),
        humanFootMalleolusOf("medial", k, body, sign, side),
      ]),
      ...toes.map(
        (t: IAutoMovieHumanFootToeSpan.IToe, i: number): IAutoMovieLoftChain =>
          humanFootToeChainOf(t, name(t.name), sign, axes[i]!),
      ),
    ],
    events: [
      {
        parent: name("leg.{side}"),
        direction: "down",
        splits: [{ child: name("foot.{side}"), arcs: [[0, HUMAN_FOOT_GEOMETRY_TWO_PI]] }],
      },
      {
        parent: name("foot.{side}"),
        direction: "down",
        web: true,
        splits: sign === 1 ? splits : [...splits].reverse(),
      },
    ],
    poles: toes.map(
      (t: IAutoMovieHumanFootToeSpan.IToe): IAutoMovieHumanSurfacePole => ({
        chain: name(t.name),
        end: "bottom",
        critical: true,
        point: humanFootGeometrySided(t.pole, sign),
      }),
    ),
    nails: toes.map(
      (
        t: IAutoMovieHumanFootToeSpan.IToe,
        i: number,
      ): IAutoMovieHumanNailWindow =>
        humanFootToeChainNail(t, name(t.name), sign, axes[i]![0]),
    ),
  };
}
