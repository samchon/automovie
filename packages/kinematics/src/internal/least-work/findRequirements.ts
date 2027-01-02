import type { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedMotion,
  IAutoMovieWorkObserver,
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
import { isolateTableBorders } from "./isolateTableBorders";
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
 * @param work Charged before each part that is tested anew and each reading of a measure. It changes no answer.
 * @returns One answer for each requirement. Their order does not depend on the movement.
 */
export function findRequirements(
  props: AutoMovieKinematicsBaseChecking.IProps,
  keep: ReturnType<typeof keepAnswers>,
  held: ReturnType<typeof prepareHeldReads>,
  publish: (save: () => void) => void = (save) => save(),
  wantedOf: ReturnType<typeof prepareWantedPlaces> = prepareWantedPlaces(props),
  work?: IAutoMovieWorkObserver,
): readonly IFindings[] {
  const { staging, schedule, pieces, interval: looked } = props;
  const { rigs, statements, parts, weigh }: IPreparedCheck = props.prepared ??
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
      weigh,
    );
    // Spreading the context would read its lazy lists before any measure asks.
    if (work) Object.assign(measureContext, { work });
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
    const known: KeptPart | null = sources.length === 0
      ? null
      : firstPart(sources.map(({ part }) => part));
    const found = whole ?? tellFaults(one, window, test(window, work
      ? (part) => {
          const stands = known === null ? null : known(part);
          if (stands === null) work.debit("operations");
          return stands;
        }
      : known ?? (() => null)));
    // A retained answer can have a new statement number, or lose its last
    // unproved part when the played window ends earlier.
    const statement = one.statement >= 0 && staging.statements[one.statement]!.statement.type === "relation" &&
      found.parts?.some((part) => part.unproved?.length) ? one.statement : undefined;
    if (whole && whole.asked?.statement === statement) return whole;
    return {
      ...found,
      asked: { name, interval: one.interval, anchors: one.anchors, ...(statement !== undefined && { statement }) },
    };
  };
  const nameOf: ReturnType<typeof nameRequirements> = nameRequirements();
  return parts({ ...props, wantedOf, publish },
    (body: number): readonly IFindings[] => {
      const own = rigs[body]!;
      let sorted: readonly IAutoMovieResolvedPieces[] | undefined;
      // Local per-look crossing index discarded at the end of this check; keyed by exact
      // `(leader, rows, width, seconds)` without aliasing or mutating stretches.
      const bordersByLeader = new Map<
        Float64Array,
        {
          readonly rows: Float64Array;
          readonly width: number;
          readonly seconds: number;
          readonly borders: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[];
        }[]
      >();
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
        tableBorders: (leader, seconds, rows, width) => {
          let entries = bordersByLeader.get(leader);
          if (entries !== undefined) {
            for (let i: number = 0; i < entries.length; ++i) {
              const entry = entries[i]!;
              if (
                entry.rows === rows &&
                entry.width === width &&
                Object.is(entry.seconds, seconds)
              )
                return entry.borders;
            }
          } else {
            entries = [];
            bordersByLeader.set(leader, entries);
          }
          const borders = isolateTableBorders(leader, seconds, rows, width);
          entries.push({ rows, width, seconds, borders });
          return borders;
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
