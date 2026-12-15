import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanTrunkInputs,
} from "@automovie/interface";

import { humanShoulderDatumCreate } from "../../../internal/arm/shoulder-datum/humanShoulderDatumCreate";
import { humanShoulderDatumOverlapStation } from "../../../internal/arm/shoulder-datum/humanShoulderDatumOverlapStation";

/** Shared shoulder attachment from public dimensions and the original neck cut, before either adjoining part. */
export namespace AutoMovieHumanShoulderDatum {
  /** Legacy column support station only; it never changes an anatomical acromion or GH datum. */
  export function overlapStation(acromion: number, receiver: number): number {
    return humanShoulderDatumOverlapStation(acromion, receiver);
  }

  /** Direct canonical-left acromion/GH definition; no trunk or arm curves are evaluated. */
  export function create(
    inputs: Pick<
      IAutoMovieHumanTrunkInputs,
      "acromion" | "biacromial" | "scale"
    >,
    stature: number,
    neckSupport: Readonly<AutoMovieVector3Tuple>,
    halfBreadth: number | undefined = undefined,
  ): IAutoMovieHumanLimbRest.IShoulder {
    return humanShoulderDatumCreate(inputs, stature, neckSupport, halfBreadth);
  }
}
