import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanMouthConstructionParams } from "../../head/mouth-construction/IHumanMouthConstructionParams";
import type { IHumanMouthPlacement } from "../../head/mouth-construction/IHumanMouthPlacement";
import { cutHumanMouth } from "../../head/mouth-construction/cutHumanMouth";
import { humanMouthParts } from "../../head/mouth-construction/humanMouthParts";
import { humanMouthPartChord } from "../../head/mouth-construction/humanMouthPartChord";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";

/**
 * The oral fissure, the lining and the mouth's parts, delegating to the
 * mouth builders using the supplied oral anatomy.
 */
export namespace AutoMovieHumanF1MouthConstruction {
  /**
   * Open the oral fissure in the head wall along the lips' contact line and
   * line the mouth behind it.
   */
  export function cut(
    placed: Pick<IHumanMouthPlacement, "point">,
    chart: IHumanMouthPlacement["chart"],
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
    params: IHumanMouthConstructionParams,
    hostSurface?: IAutoMovieSolidSurface,
    lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
    includeAperture?: true,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): {
    node: IAutoMovieConstructionNode;
    mouth: IAutoMovieHumanMouthConstruction.IOutput;
  };
  export function cut(
    placed: Pick<IHumanMouthPlacement, "point">,
    chart: IHumanMouthPlacement["chart"],
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
    params: IHumanMouthConstructionParams,
    hostSurface: IAutoMovieSolidSurface | undefined,
    lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> | undefined,
    includeAperture: false,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): {
    node: IAutoMovieConstructionNode;
    mouth: { readonly mouth: IAutoMovieHumanOralAnatomy };
  };
  export function cut(
    placed: Pick<IHumanMouthPlacement, "point">,
    chart: IHumanMouthPlacement["chart"],
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
    params: IHumanMouthConstructionParams,
    hostSurface?: IAutoMovieSolidSurface,
    lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
    includeAperture?: boolean,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): {
    node: IAutoMovieConstructionNode;
    mouth:
      | IAutoMovieHumanMouthConstruction.IOutput
      | { readonly mouth: IAutoMovieHumanOralAnatomy };
  };
  export function cut(
    placed: Pick<IHumanMouthPlacement, "point">,
    chart: IHumanMouthPlacement["chart"],
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
    params: IHumanMouthConstructionParams,
    hostSurface?: IAutoMovieSolidSurface,
    lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
    includeAperture: boolean = true,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): {
    node: IAutoMovieConstructionNode;
    mouth:
      | IAutoMovieHumanMouthConstruction.IOutput
      | { readonly mouth: IAutoMovieHumanOralAnatomy };
  } {
    return cutHumanMouth(
      { point: placed.point, chart },
      host,
      hostFace,
      sources,
      params,
      hostSurface,
      lofts,
      includeAperture,
      phaseTimer,
    );
  }

  /** The teeth's crowns, the gums and the tongue as closed lofts. */
  export function parts(
    mouth: IAutoMovieHumanOralAnatomy,
    params: Pick<IHumanMouthConstructionParams, "partStepMm">,
  ): IAutoMovieViewPart[] {
    return humanMouthParts(mouth, params.partStepMm);
  }

  /** Largest distance a part's triangles stand off its surface, metres. */
  export function chord(
    params: Pick<IHumanMouthConstructionParams, "partChordMm">,
  ): number {
    return humanMouthPartChord(params);
  }
}
