import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPasses } from "../leg-solving/IPasses";
import { sameInput } from "../span-recalling/sameInput";
import { isSameStage } from "../staged-motion/isSameStage";
import type { IMovementGround } from "./IMovementGround";
import { prepareMovementGround } from "./prepareMovementGround";

/**
 * Let the distances of one staging after another be asked over what its movements have in common.
 *
 * The services stay the ones that are handed over, so whoever counts or records them still does. Only the
 * staging that was asked last is kept, because whoever changes a statement goes on with the changed ones.
 *
 * When `seen` supplies clearance looks from an earlier edition keyed by play place (matching `bindChecks`),
 * each call site reuses its matching earlier search before falling back to intra-play history.
 */
export function bindClearances(
  { measureClearances, readClearances }: Pick<IPasses, "measureClearances" | "readClearances">,
  seen?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast> | AutoMovieKinematicsClearanceMeasuring.ILast,
): Pick<IPasses, "measureClearances" | "readClearances"> & {
  readonly clearances: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>;
  readonly enterClearance: (name: string) => void;
} {
  let known: { readonly ground: IMovementGround; readonly rules: Movement["prepared"]["rules"] } | null = null;
  let search: AutoMovieKinematicsClearanceMeasuring.ILast | undefined;
  let place: string = "";
  let order: number = 0;
  const clearances: Map<string, AutoMovieKinematicsClearanceMeasuring.ILast> = new Map();
  const seenMap: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast> | undefined =
    seen !== undefined && !("measured" in seen) ? seen : undefined;
  const singleSeen: AutoMovieKinematicsClearanceMeasuring.ILast | undefined =
    seen !== undefined && "measured" in seen && !seen.findings && seen.measured.searches?.size
      ? seen
      : undefined;
  const lastSeen: AutoMovieKinematicsClearanceMeasuring.ILast | undefined = (() => {
    if (singleSeen !== undefined) return singleSeen;
    if (seenMap === undefined) return undefined;
    let tail: AutoMovieKinematicsClearanceMeasuring.ILast | undefined;
    for (const one of seenMap.values())
      if (!one.findings && one.measured.searches?.size) tail = one;
    return tail;
  })();
  const on = <Props extends Movement>(props: Props): Props => {
    if (props.ground !== undefined) return props;
    const { prepared, schedule, staging } = props;
    if (
      known === null ||
      known.ground.schedule !== schedule ||
      !isSameStage(known.ground.staging, staging) ||
      // Joining the rig answers can give each step a fresh outer array.
      // Its order, parts and signed distances must all agree.
      !sameInput(known.rules, prepared.rules)
    ) {
      known = { ground: prepareMovementGround(props), rules: prepared.rules };
      search = undefined;
    }
    return { ...props, ground: known.ground };
  };
  function read(
    props: Movement,
    need: "stages",
  ): Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds">;
  function read(props: Movement): AutoMovieKinematicsClearanceMeasuring.IReader;
  function read(
    props: Movement,
    need?: "stages",
  ): AutoMovieKinematicsClearanceMeasuring.IReader | Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> {
    return need === undefined
      ? readClearances(on(props))
      : readClearances(on(props), need);
  }
  return {
    clearances,
    enterClearance: (name: string) => {
      place = name;
      order = 0;
    },
    measureClearances: (unit, props) => {
      const input = on(props);
      const { staging, schedule, pieces, moving, later, last } = input;
      // A caller supplying its own ground also owns its replay history.
      if (props.ground !== undefined) return measureClearances(unit, input);
      const name: string = `${place}/${order++}`;
      if (search && (search.staging !== staging || search.schedule !== schedule || last?.findings))
        search = undefined;
      const namedSeen = seenMap?.get(name);
      const usableNamed =
        namedSeen && !namedSeen.findings && namedSeen.measured.searches?.size
          ? namedSeen
          : undefined;
      const fallback = usableNamed ?? lastSeen;
      const pick = (
        entry: AutoMovieKinematicsClearanceMeasuring.ILast | undefined,
      ): AutoMovieKinematicsClearanceMeasuring.ILast | undefined =>
        entry && !last?.findings && entry.measured !== last?.measured
          ? entry.staging === staging
            ? entry
            : { ...entry, staging: undefined }
          : undefined;
      const candidate: AutoMovieKinematicsClearanceMeasuring.ILast | undefined =
        usableNamed !== undefined
          ? pick(usableNamed) ?? (search && search.measured !== last?.measured ? search : undefined)
          : search && search.measured !== last?.measured
            ? search
            : pick(fallback);
      const result = measureClearances(
        unit,
        candidate ? { ...input, lastSearch: candidate } : input,
      );
      if (!result.success || result.warnings?.length) search = undefined;
      else if (result.value.searches?.size) {
        const entry: AutoMovieKinematicsClearanceMeasuring.ILast = {
          staging,
          schedule,
          pieces,
          moving,
          later,
          measured: result.value,
        };
        search = entry;
        clearances.set(name, entry);
      }
      return result;
    },
    readClearances: read,
  };
}

type Movement = AutoMovieKinematicsClearanceMeasuring.IMovement;
