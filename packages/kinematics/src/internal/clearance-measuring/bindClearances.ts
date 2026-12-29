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
 */
export function bindClearances(
  { measureClearances, readClearances }: Pick<IPasses, "measureClearances" | "readClearances">,
  beside?: AutoMovieKinematicsClearanceMeasuring.ILast,
): Pick<IPasses, "measureClearances" | "readClearances"> {
  let known: { readonly ground: IMovementGround; readonly rules: Movement["prepared"]["rules"] } | null = null;
  let search: AutoMovieKinematicsClearanceMeasuring.ILast | undefined;
  const fallback: AutoMovieKinematicsClearanceMeasuring.ILast | undefined =
    beside && !beside.findings && beside.measured.searches?.size
      ? beside
      : undefined;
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
    measureClearances: (unit, props) => {
      const input = on(props);
      const { staging, schedule, pieces, moving, later, last } = input;
      // A caller supplying its own ground also owns its replay history.
      if (props.ground !== undefined) return measureClearances(unit, input);
      if (search && (search.staging !== staging || search.schedule !== schedule || last?.findings))
        search = undefined;
      const candidate: AutoMovieKinematicsClearanceMeasuring.ILast | undefined =
        search && search.measured !== last?.measured
          ? search
          : fallback && !last?.findings && fallback.measured !== last?.measured
            ? fallback.staging === staging
              ? fallback
              : { ...fallback, staging: undefined }
            : undefined;
      const result = measureClearances(
        unit,
        candidate ? { ...input, lastSearch: candidate } : input,
      );
      if (!result.success || result.warnings?.length) search = undefined;
      else if (result.value.searches?.size)
        search = { staging, schedule, pieces, moving, later, measured: result.value };
      return result;
    },
    readClearances: read,
  };
}

type Movement = AutoMovieKinematicsClearanceMeasuring.IMovement;
