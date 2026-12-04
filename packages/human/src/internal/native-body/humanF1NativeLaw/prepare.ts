import type { IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieHumanF1NativeRoot, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import { AutoMovieHumanF1NativeCalibration } from "../../../generation/AutoMovieHumanF1NativeCalibration";
import { buildHumanF1Native } from "../AutoMovieHumanF1NativeBuild";
import type { HumanF1NativeBuildResult } from "../AutoMovieHumanF1NativeBuild";

export function prepare(
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1NativeLaw.IPrepared {
  const began: number = performance.now();
  let nativeSourceReadAttempts: number = 0;
  const {
    fields,
    projectionOwner,
  }: AutoMovieHumanF1NativeCalibration.IReference =
    AutoMovieHumanF1NativeCalibration.readReference(
      original,
      originals,
      (): void => {
        nativeSourceReadAttempts++;
      },
    );
  const breastProjection: AutoMovieHumanF1BreastProjection.IPrepared =
    AutoMovieHumanF1BreastProjection.prepare(original, originals);
  const rootCalibrations: Map<
    string,
    IAutoMovieHumanF1NativeRoot.ICalibration
  > = new Map();
  return {
    fields,
    calibration: {
      nativeSourceReadAttempts,
      originalProjection: projectionOwner.calibration,
      milliseconds: performance.now() - began,
    },
    apply: (
      next: IAutoMovieHumanF1NativeLaw.IFields,
      bone: IAutoMovieHumanF1.IAssembly,
    ): IAutoMovieHumanF1.IAssembly => {
      const result: HumanF1NativeBuildResult =
        buildHumanF1Native(
          { scope: "all", fields: next },
          original,
          bone,
          originals,
          fields,
          rootCalibrations,
          projectionOwner,
          breastProjection,
        );
      if (result.scope !== "all")
        throw new Error("complete native builder returned another scope");
      return result.assembly;
    },
    tapeFamilies: (
      next: IAutoMovieHumanF1NativeLaw.ITapeFields,
    ): IAutoMovieHumanF1NativeLaw.ITapeFamilies => {
      const result: HumanF1NativeBuildResult =
        buildHumanF1Native(
          { scope: "tapes", fields: next },
          original,
          original,
          originals,
          fields,
          rootCalibrations,
          projectionOwner,
          breastProjection,
        );
      if (result.scope !== "tapes")
        throw new Error("tape native builder returned another scope");
      return { trunk: result.trunk, breast: result.breast };
    },
  };
}
