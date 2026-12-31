import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IPasses } from "../leg-solving/IPasses";
import { isSameStage } from "../staged-motion/isSameStage";
import type { IPreparedCheck } from "./IPreparedCheck";
import { balancedLook } from "./balancedLook";
import { prepareCheck } from "./prepareCheck";

/**
 * Let one movement of a staging after another be tested against what all of them are asked.
 *
 * The service stays the one that is handed over, so whoever counts it still does. Only the staging and
 * the seconds that were asked last are kept, because whoever changes them goes on with the changed ones.
 *
 * Each look is kept under its place in the play, so that another play, such as one behind an edit, finds what
 * it saw there. The first look finds the last one of the other play too, since a body that is taken from it
 * is finished from the begin on. A kept look holds only what it was handed and its answer.
 *
 * @param seen The looks of the other play, or nothing.
 */
export function bindChecks(
  { checkBase, weighRig }: Pick<IPasses, "checkBase" | "weighRig">,
  seen: ReadonlyMap<string, ILast> = new Map(),
): IBoundChecks {
  let known: IPreparedCheck | null = null;
  let place: string = "";
  let order: number = 0;
  let keptBodies: ReadonlySet<number> | undefined;
  const finalSeen: ILast | undefined = [...seen.values()].at(-1);
  let finalWithKept: ILast | undefined;
  const looks: Map<string, ILast> = new Map();
  return {
    looks,
    enter: (name) => {
      place = name;
      order = 0;
    },
    setKeptBodies: (bodies) => {
      keptBodies = bodies.size > 0 ? bodies : undefined;
      finalWithKept = finalSeen !== undefined && keptBodies !== undefined
        ? { ...finalSeen, keptBodies }
        : undefined;
    },
    checkBase: (unit, props) => {
      if (props.prepared !== undefined) return checkBase(unit, props);
      if (
        known === null ||
        known.schedule !== props.schedule ||
        known.reads !== props.reads ||
        !isSameStage(known.staging, props.staging)
      )
        known = prepareCheck(props, known, weighRig);
      const name: string = props.skipSupports === true ? `${place}/${order}` : `${place}/${order++}`;
      const namedSeen: ILast | undefined = seen.get(name);
      const tailSeen: ILast | undefined = props.last === null || keptBodies !== undefined
        ? (finalWithKept ?? finalSeen)
        : undefined;
      const beside: ReadonlySet<ILast | undefined> = new Set([
        namedSeen === finalSeen && finalWithKept !== undefined ? finalWithKept : namedSeen,
        tailSeen,
      ]);
      const found: ReturnType<IPasses["checkBase"]> =
        checkBase(unit, { ...props, prepared: known, beside: [...beside].filter((
          one,
        ) => one !== undefined) });
      if (found.success && props.skipSupports !== true) {
        const { staging, schedule, pieces, masses, wanted, tracks, forces, loose, blows, interval, last } = props;
        looks.set(name, {
          staging, schedule, pieces, masses, wanted, interval,
          ...(tracks === undefined ? {} : { tracks }),
          ...(forces === undefined ? {} : { forces }),
          ...(loose === undefined ? {} : { loose }),
          ...(blows === undefined ? {} : { blows }),
          checked: found.value,
          before: balancedLook(last)?.checked.answers ?? null,
        });
      }
      return found;
    },
  };
}

type ILast = AutoMovieKinematicsBaseChecking.ILast;

/** The bound test, with what it has seen. */
interface IBoundChecks extends Pick<IPasses, "checkBase"> {
  /** Every look so far by its place. */
  readonly looks: ReadonlyMap<string, ILast>;

  /** Name the part of the play that follows. Its looks are counted from there. */
  readonly enter: (name: string) => void;

  /** Record bodies kept unchanged from the prior edition so their final balance answers stand. */
  readonly setKeptBodies: (bodies: ReadonlySet<number>) => void;
}
