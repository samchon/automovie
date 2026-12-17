import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanF1RootContact } from "../../root-attachment/f1-native-root-contact/IHumanF1RootContact";
import { prepareHumanF1RootContact } from "../../root-attachment/f1-native-root-contact/prepareHumanF1RootContact";
import type { IAutoMovieHumanF1NativeRoot } from "../f1-contracts/IAutoMovieHumanF1NativeRoot";

/** Original or transported cutter seeds on a native host surface. */
export namespace AutoMovieHumanF1NativeRootContact {
  /** Emitted seed and source-addressed observations before contact search. */
  export type IResult = IHumanF1RootContact;

  /** Seed a dependent cutter against the current host. */
  export function create(
    spec: IAutoMovieHumanF1NativeRoot.IRootSpec,
    before: IAutoMovieViewPart,
    current: IAutoMovieViewPart,
    old: IAutoMovieHumanF1NativeRoot.ISeed,
    hostFace: string,
    host: IAutoMovieViewPart,
  ): IResult {
    return prepareHumanF1RootContact(
      spec,
      before,
      current,
      old,
      hostFace,
      host,
    );
  }
}
