import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanAssemblySource } from "./IHumanAssemblySource";
import type { IHumanBodyAssembly } from "./IHumanBodyAssembly";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import { placeHumanAssembly } from "./placeHumanAssembly";
import { refitHumanAssemblyRoots } from "./refitHumanAssemblyRoots";

/**
 * Prepare one immutable assembly source for repeated poses.
 *
 * The arm extension adds a buried knot. The port rails still measure from
 * the exposed arm in the supplied reference, before that extension.
 */
export function prepareHumanAssembly(
  input: IHumanAssemblySource,
): IHumanBodyAssembly {
  const { reference }: IHumanAssemblySource = input;
  const neutral: IHumanNeutralAssembly = {
    ...reference,
    body: {
      ...reference.body,
      arm: AutoMovieHumanRootMerge.extend(reference.body.arm, input.armRoot),
    },
  };
  return {
    neutral,
    assemble(
      params: IHumanBodyConstructionParams,
      pose?: Parameters<typeof placeHumanAssembly>[1],
      chain?: readonly IAutoMovieHumanSegmentJoint[],
      profile?: IHumanConstructionProfile,
    ): ReturnType<typeof placeHumanAssembly> {
      const start: number = profile === undefined ? 0 : performance.now();
      try {
        return placeHumanAssembly(
          params.crotch.profile === neutral.crotchProfile
            ? neutral
            : { ...neutral, crotchProfile: params.crotch.profile },
          pose,
          chain,
          undefined,
          (
            placed: ReturnType<typeof placeHumanAssembly>,
          ): IHumanNeutralAssembly["roots"] =>
            refitHumanAssemblyRoots(input, placed, params),
        );
      } finally {
        if (profile !== undefined)
          profile.stages.push({
            stage: "assemble",
            milliseconds: performance.now() - start,
          });
      }
    },
  };
}
