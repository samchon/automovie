import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import type { IFaults } from "./IFaults";
import type { IFindings } from "./IFindings";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { IRequirement } from "./IRequirement";
import type { IRigRequirement } from "./IRigRequirement";
import type { KeptPart } from "./KeptPart";
import { firstPart } from "./firstPart";
import type { keepAnswers } from "./keepAnswers";
import { movementIndex } from "./movementIndex";
import { nameRequirements } from "./nameRequirements";
import { prepareCheck } from "./prepareCheck";
import type { prepareHeldReads } from "./prepareHeldReads";
import { prepareJoints } from "./prepareJoints";
import { prepareWantedPlaces } from "./prepareWantedPlaces";
import { statementRequirements } from "./statementRequirements";
import { tellFaults } from "./tellFaults";

/**
 * Test everything that the joints of the rigs and the statements ask of a movement.
 *
 * @param keep Gives the answers of earlier looks that still stand.
 * @param held Adds the holders of the bodies that something reads.
 * @returns One answer for each requirement. Their order does not depend on the movement.
 */
export function findRequirements(
  props: AutoMovieKinematicsBaseChecking.IProps,
  keep: ReturnType<typeof keepAnswers>,
  held: ReturnType<typeof prepareHeldReads>,
  publish: (save: () => void) => void = (save) => save(),
  wantedOf: ReturnType<typeof prepareWantedPlaces> = prepareWantedPlaces(props),
): readonly IFindings[] {
  const { staging, schedule, pieces, interval: looked } = props;
  const { rigs, statements, parts }: IPreparedCheck = props.prepared ??
    prepareCheck(props);
  let drafted: IAutoMovieStagedMotion | undefined;
  const draft = (): IAutoMovieStagedMotion => {
    drafted ??= AutoMovieKinematicsMotionWriting.draft({
      staging,
      schedule,
      pieces,
      loose: [],
      events: [],
    }).value;
    return drafted;
  };
  let measureContext: IMeasureContext | undefined;
  const context = (): IMeasureContext => {
    measureContext ??= createContext(
      { staging, schedule, motion: draft(), tracks: props.tracks ?? [] },
      null,
    );
    return measureContext;
  };
  let index: ReturnType<typeof movementIndex> | undefined;
  const indexed = {
    ...props,
    indexMovement: () => {
      index ??= movementIndex(props);
      return index;
    },
  };
  const piecesOf = (body: number): readonly IAutoMovieResolvedPieces[] =>
    indexed.indexMovement().byBody.get(body) ?? [];
  const answer = (
    name: string,
    one: Omit<IRequirement, "test">,
    test: (interval: IAutoMovieMotionInterval, kept: KeptPart) => IFaults,
  ): IFindings => {
    const window: IAutoMovieMotionInterval = {
      start: Math.max(looked.start, one.interval.start),
      end: Math.min(looked.end, one.interval.end),
    };
    if (window.start > window.end) return { violations: [], untested: [] };
    const { whole, sources }: ReturnType<typeof keep> = keep(
      "requirements",
      name,
      one,
    );
    return whole ?? {
      ...tellFaults(one, window, test(window, firstPart(sources.map((
        { part },
      ) => part)))),
      asked: { name, interval: one.interval, anchors: one.anchors },
    };
  };
  const nameOf: ReturnType<typeof nameRequirements> = nameRequirements();
  return parts({ ...props, wantedOf, publish },
    (body: number): readonly IFindings[] => {
      const own = rigs[body]!;
      let sorted: readonly IAutoMovieResolvedPieces[] | undefined;
      const look: IRigRequirement.ILook = {
        props,
        joints: prepareJoints(() => piecesOf(body), body),
        pieces: () => {
          sorted ??= [...piecesOf(body)].sort(
            (
              a: IAutoMovieResolvedPieces,
              b: IAutoMovieResolvedPieces,
            ): number => a.interval.start - b.interval.start,
          );
          return sorted;
        },
      };
      return own.map(({ name, requirement }: IPreparedCheck.IRig): IFindings =>
        answer(name, requirement, (interval, kept) => requirement.test(look, interval, kept)));
    },
    (number: number): readonly IFindings[] => {
      const prepared = statements[number];
      return prepared === undefined || prepared === null ? [] : statementRequirements(indexed, number, prepared, held, draft, wantedOf, context).map(
        (one: IRequirement): IFindings => answer(nameOf(one), one, one.test),
      );
    },
  );
}
