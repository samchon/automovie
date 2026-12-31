import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { ITimed } from "../internal/leg-solving/ITimed";
import type { ILooseRequest } from "../internal/loose-running/ILooseRequest";
import * as bodiesOfRequestModule from "../internal/loose-running/bodiesOfRequest";
import { looseKey } from "../internal/loose-running/looseKey";
import * as bodiesOfStatementModule from "../internal/staging-opening/bodiesOfStatement";
import { declaredCycle } from "../internal/staging-opening/declaredCycle";
import { durationKeys } from "../internal/staging-opening/durationKeys";
import { momentKeys } from "../internal/staging-opening/momentKeys";
import { addressKey } from "../internal/staging-reading/addressKey";

/** Name the parts of a staging, so that another reading of it finds them again. */
export namespace AutoMovieKinematicsStagingNaming {
  /** An address as one text, for whoever finds the same occurrence in another reading. */
  export function nameAddress(
    address: IAutoMovieStagingAddress | null,
  ): string {
    return addressKey(address);
  }

  /**
   * Name every moment of a staging so that another reading of it has the same name for it.
   *
   * A moment is named by its owner and its side. One at an offset has both from the moment that it
   * is counted from, and one at a share belongs to whoever asked for it first. So these are named
   * by the moments that they hang on, which always have smaller numbers.
   */
  export function nameMoments(
    staging: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
  ): readonly string[] {
    return momentKeys(staging);
  }

  /**
   * Name every declared duration of a staging so that another reading of it has the same name.
   *
   * It is named by what asks for it and by its two moments. Several of one kind follow the text and
   * are counted.
   *
   * @param moments The names of the moments, by `momentKeys`.
   */
  export function nameDurations(
    staging: Pick<IAutoMovieResolvedStaging, "durations">,
    moments: readonly string[],
  ): readonly string[] {
    return durationKeys(staging, moments);
  }

  /** Name what moves by itself in a request, the same in every reading of the staging. */
  export function nameLoose(
    staging: Pick<ITimed["staging"], "bodies">,
    request: Pick<ILooseRequest, "members">,
  ): string {
    return looseKey(staging, request);
  }

  /** Numbers of the bodies that move in a request or lead it, each once and rising. */
  export function bodiesOfRequest(
    request: Pick<ILooseRequest, "members" | "leaders">,
  ): Int32Array {
    return bodiesOfRequestModule.bodiesOfRequest(request);
  }

  /**
   * Numbers of the bodies whose movement decides what a statement measures, each once and rising.
   *
   * What it reads of another statement by name, such as the force of a relation, is read from the
   * bodies of that one.
   */
  export function bodiesOfStatement(
    statements: readonly IAutoMovieResolvedStatement[],
    asked: IAutoMovieResolvedStatement,
  ): readonly number[] {
    return bodiesOfStatementModule.bodiesOfStatement(statements, asked);
  }

  /** The cycle that the author wrote at an address, or `null` when something else stands there. */
  export function cycleAt(
    statements: readonly IAutoMovieStagingStatement[],
    address: IAutoMovieStagingAddress,
  ): IAutoMovieStagingCycle | null {
    return declaredCycle(statements, address);
  }
}
