import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanBreastAttachmentParams } from "./IHumanBreastAttachmentParams";
import { carryHumanBreastMound } from "./carryHumanBreastMound";

/**
 * Wrap a native conic breast family so its source, lofted part, and bilateral
 * mirror all carry the axial attachment offset `advanceMm` via
 * `carryHumanBreastMound` (`Derived` functional composition over native family
 * callbacks).
 */
export function placeHumanBreastMound(
  family: IAutoMovieHumanConicLoft.IFamily,
  railMm: number,
  advanceMm: number,
  params: Pick<
    IHumanBreastAttachmentParams,
    "proximalTaperShare" | "proximalPitchMm"
  >,
): IAutoMovieHumanConicLoft.IFamily {
  if (advanceMm === 0) return family;
  const native: IAutoMovieHumanConicLoft.INative | undefined = family.native;
  if (native === undefined)
    throw new Error("mammary attachment requires the native mound source");
  return {
    ...family,
    native: {
      axis: native.axis,
      source: (owner: IAutoMovieHumanConicLoft.IFamily): IAutoMovieViewPart =>
        carryHumanBreastMound(
          native.source({ ...owner, native }),
          railMm,
          advanceMm,
          params,
        ),
      part: (
        owner: IAutoMovieHumanConicLoft.IFamily,
        stations: readonly number[],
      ): IAutoMovieViewPart =>
        carryHumanBreastMound(
          native.part({ ...owner, native }, stations),
          railMm,
          advanceMm,
          params,
        ),
      mirror: (
        owner: IAutoMovieHumanConicLoft.IFamily,
        name: string,
      ): IAutoMovieHumanConicLoft.IFamily =>
        placeHumanBreastMound(
          native.mirror({ ...owner, native }, name),
          railMm,
          advanceMm,
          params,
        ),
    },
  };
}
