import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanBranchEvent, IAutoMovieHumanBranchSplit, IAutoMovieHumanFootBody, IAutoMovieHumanFootBones, IAutoMovieHumanFootConstruction, IAutoMovieHumanFootFrame, IAutoMovieHumanFootPrior, IAutoMovieHumanFootToeSpan, IAutoMovieHumanFootWebLine, IAutoMovieHumanFootWebRing, IAutoMovieHumanNailWindow, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanFootBody } from "../../../generation/AutoMovieHumanFootBody";
import { AutoMovieHumanFootBodyChain } from "../../../generation/AutoMovieHumanFootBodyChain";
import { AutoMovieHumanFootBones } from "../../../generation/AutoMovieHumanFootBones";
import { AutoMovieHumanFootCrestForefoot } from "../../../generation/AutoMovieHumanFootCrestForefoot";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootKnots } from "../../../generation/AutoMovieHumanFootKnots";
import { AutoMovieHumanFootMalleolus } from "../../../generation/AutoMovieHumanFootMalleolus";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";
import { AutoMovieHumanFootReflection } from "../../../generation/AutoMovieHumanFootReflection";
import { AutoMovieHumanFootToeChain } from "../../../generation/AutoMovieHumanFootToeChain";
import { AutoMovieHumanFootToeSpan } from "../../../generation/AutoMovieHumanFootToeSpan";
import { AutoMovieHumanFootWebLine } from "../../../generation/AutoMovieHumanFootWebLine";
import { AutoMovieHumanFootWebRing } from "../../../generation/AutoMovieHumanFootWebRing";

export function add(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanFootConstruction.IInputs,
): IAutoMovieHumanBodyCalibration {
  const feet: IFoot[] = (["left", "right"] as const).map(
    (side: "left" | "right"): IFoot =>
      foot(inputs[side], side, calibration.diagnostics ?? []),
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

/*
 * One side's chains, events and poles.
 */
interface IFoot {
  chains: IAutoMovieLoftChain[];
  events: IAutoMovieHumanBranchEvent[];
  poles: IAutoMovieHumanSurfacePole[];
  nails: IAutoMovieHumanNailWindow[];
}

/*
 * One side's foot: the left construction with this side's dimensions, reflected.
 * Parameter d: The side's dimensions.
 * Parameter side: Which side.
 * Parameter diagnostics: The list a degraded piece records into.
 */
function foot(
  d: IAutoMovieHumanFootFrame.IDimensions,
  side: "left" | "right",
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IFoot {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const centres: IAutoMovieHumanFootBones.ICentres =
    AutoMovieHumanFootBones.of(d, 1);
  const k: IAutoMovieHumanFootFrame.IFrame = centres.frame;
  const line: IAutoMovieHumanFootWebLine.IWebLine =
    AutoMovieHumanFootWebLine.of({
      frame: k,
      depth: AutoMovieHumanFootCrestForefoot.prepareDepth(),
    });
  const guides: IAutoMovieHumanFootBody.IGuides =
    AutoMovieHumanFootKnots.guides(k, line);
  const body: IAutoMovieHumanFootBody.IBody = AutoMovieHumanFootBody.of({
    frame: k,
    line,
    guides,
    diagnostics,
    producer: `foot.${side}`,
  });
  const web: IAutoMovieHumanFootWebRing.IWebRing =
    AutoMovieHumanFootWebRing.of(k, body);
  const toes: IAutoMovieHumanFootToeSpan.IToe[] =
    AutoMovieHumanFootPrior.PRIOR.toes.map(
      (
        _: IAutoMovieHumanFootPrior.IToe,
        i: number,
      ): IAutoMovieHumanFootToeSpan.IToe =>
        AutoMovieHumanFootToeSpan.of({
          frame: k,
          lines: centres.lines,
          index: i,
        }),
    );
  function name(n: string): string {
    return n.replace("{side}", side);
  }
  const splits: IAutoMovieHumanBranchSplit[] =
    AutoMovieHumanFootPrior.PRIOR.toes.map(
      (
        t: IAutoMovieHumanFootPrior.IToe,
        i: number,
      ): IAutoMovieHumanBranchSplit => ({
        child: name(t.name),
        arcs: AutoMovieHumanFootReflection.arcs(web.arcs[i]!, sign),
      }),
    );
  return {
    chains: [
      AutoMovieHumanFootBodyChain.of(body, name("foot.{side}"), sign, [
        AutoMovieHumanFootMalleolus.of("lateral", k, body, sign, side),
        AutoMovieHumanFootMalleolus.of("medial", k, body, sign, side),
      ]),
      ...toes.map(
        (t: IAutoMovieHumanFootToeSpan.IToe): IAutoMovieLoftChain =>
          AutoMovieHumanFootToeChain.of(t, name(t.name), sign),
      ),
    ],
    events: [
      {
        parent: name("leg.{side}"),
        direction: "down",
        splits: [{ child: name("foot.{side}"), arcs: [[0, AutoMovieHumanFootGeometry.TWO_PI]] }],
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
        point: AutoMovieHumanFootGeometry.sided(t.pole, sign),
      }),
    ),
    nails: toes.map(
      (t: IAutoMovieHumanFootToeSpan.IToe): IAutoMovieHumanNailWindow =>
        AutoMovieHumanFootToeChain.nail(t, name(t.name), sign),
    ),
  };
}
