import type { AutoMovieHumanSex, IAutoMovieHumanEar, IAutoMovieHumanHeadInputs, IAutoMovieHumanHeadNeckLayout, IAutoMovieHumanHeadPlacement, IAutoMovieHumanNeckSource } from "@automovie/interface";
import { AutoMovieHumanEarPlace } from "../../../generation/AutoMovieHumanEarPlace";
import { AutoMovieHumanFacePlan } from "../../../generation/AutoMovieHumanFacePlan";
import { AutoMovieHumanHeadArcs } from "../../../generation/AutoMovieHumanHeadArcs";
import { AutoMovieHumanHeadLayout } from "../../../generation/AutoMovieHumanHeadLayout";
import { AutoMovieHumanHeadMassPart } from "../../../generation/AutoMovieHumanHeadMassPart";
import { AutoMovieHumanHeadNeckLayout } from "../../../generation/AutoMovieHumanHeadNeckLayout";

export function create(
  inputs: IAutoMovieHumanHeadInputs,
  sex: AutoMovieHumanSex,
  source: IAutoMovieHumanNeckSource.IOutput,
): IAutoMovieHumanHeadPlacement.IOutput {
  const layout: ReturnType<typeof AutoMovieHumanHeadLayout.create> =
    AutoMovieHumanHeadLayout.create(source, inputs);
  const tragion: number =
    layout.vertex -
    AutoMovieHumanHeadArcs.tragionDrop(inputs.head, sex) * layout.scale;
  const neck: IAutoMovieHumanHeadNeckLayout.IOutput =
    AutoMovieHumanHeadNeckLayout.create(
      layout,
      source.bottom[1],
      AutoMovieHumanHeadMassPart.SPACING,
      tragion,
    );
  function top(ear: IAutoMovieHumanEar): number {
    return (
      tragion + AutoMovieHumanEarPlace.aboveTragion(ear, sex) * layout.scale
    );
  }
  return {
    neck,
    places: {
      tragion,
      ears: {
        left: top(inputs.head.earPair.left),
        right: top(inputs.head.earPair.right),
      },
      faceExponent: AutoMovieHumanFacePlan.exponent(inputs.head, sex),
      neckOriginal: neck,
    },
  };
}
