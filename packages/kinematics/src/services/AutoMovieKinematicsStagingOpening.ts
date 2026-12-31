import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ILegRead } from "../internal/leg-solving/ILegRead";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { ITimed } from "../internal/leg-solving/ITimed";
import { adoptState } from "../internal/staging-opening/adoptState";
import * as declareRigsModule from "../internal/staging-opening/declareRigs";
import { goingOn } from "../internal/staging-opening/goingOn";
import { readDeclaration } from "../internal/staging-opening/readDeclaration";
import { silenceReading } from "../internal/staging-opening/silenceReading";
import { startFromState } from "../internal/staging-opening/startFromState";
import type { AutoMovieKinematicsStagingReading } from "./AutoMovieKinematicsStagingReading";

/** Read a declared staging and give its bodies the state from which it begins. */
export namespace AutoMovieKinematicsStagingOpening {
  /**
   * Admit the rigs and put numbers in place of names.
   *
   * The work goes on with whatever could be read. A body without a rig is left out by the
   * reading, with what names it, and every other fault is mended or left out there as well. So
   * one answer holds every fault of the declaration beside the staging that can be played.
   *
   * Links that only follow and that the staging does not name are left out of the rigs. Such are
   * those of a chain, and whoever reads a frame of the motion places them from what leads them.
   *
   * All places in the findings are those of the declaration.
   */
  export function read(props: {
    readonly passes: Pick<IPasses, "admitRig" | "readStaging" | "findReads">;
    readonly staging: IAutoMovieStaging;

    /** The state from which it goes on. Absent or `null`, nothing went before. */
    readonly continues?: IAutoMovieStagedState | null;
    readonly rig: (
      reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;
  }): ReturnType<typeof readDeclaration> {
    return readDeclaration(props);
  }

  /**
   * Write the bodies of an earlier state in the numbers of the rigs that go on from it.
   *
   * Two stagings of one body can have left other links out of its rig, because each keeps those that
   * it names. The body is the same, and what one of them has less follows from the rest. Such a body
   * gets the rig that goes on. The numbers of links in `held` and in the relations stay those
   * of the earlier rigs, because a start is read in the world.
   *
   * @param rigs The admitted rig of each body by its id.
   * @returns The same state when every rig has the numbers of the earlier one or is another body's.
   */
  export function adopt(
    state: IAutoMovieStagedState | null,
    rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>,
  ): IAutoMovieStagedState | null {
    return adoptState(state, rigs);
  }

  /**
   * Name the bodies that can go on from an earlier motion, as the reading of a staging takes them.
   *
   * Such a body was there with the same id and the same rig. The field is absent when there is none, so
   * a staging that goes on from nothing keeps its record.
   *
   * @param rigs The admitted rig of each body by its id.
   */
  export function goOn(
    rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>,
    state: IAutoMovieStagedState | null,
  ): Pick<AutoMovieKinematicsStagingReading.IProps, "goesOn"> {
    return goingOn(rigs, state);
  }

  /** Write the state of a body as a start in the world, or `null` when it does not exist then. */
  export function start(
    body: Pick<IAutoMovieStagedState["bodies"][number], "rig" | "sample">,
  ): IAutoMovieResolvedBody.IStart | null {
    return startFromState(body);
  }

  /**
   * A staging with its rigs as they are declared, for whoever cuts a movement at the changes of their ties
   * by itself or keeps it beyond the leg.
   *
   * @param timed Its times, whose rigs may bind as they do in one leg.
   * @returns The same staging where no tie can change.
   */
  export function declareRigs(
    timed: Pick<ITimed, "staging" | "rigs">,
  ): IAutoMovieResolvedStaging {
    return declareRigsModule.declareRigs(timed);
  }

  /**
   * A reading as it would be if some of its statements did not exist, with what the others then depend on.
   *
   * It is how one statement that cannot be played is left out where it stands, while everything else
   * goes on.
   *
   * @param silent Numbers of the statements. Without any the same reading comes back.
   */
  export function silence(
    passes: Pick<IPasses, "findReads" | "tell">,
    read: ILegRead,
    silent: ReadonlySet<number>,
  ): ILegRead {
    return silenceReading(passes, read, silent);
  }
}
