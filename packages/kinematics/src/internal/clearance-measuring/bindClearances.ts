import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMovementGround } from "./IMovementGround";
import { prepareMovementGround } from "./prepareMovementGround";

type Movement = AutoMovieKinematicsClearanceMeasuring.IMovement;

/**
 * Let the distances of one staging after another be asked over what its movements have in common.
 *
 * The services stay the ones that are handed over, so whoever counts or records them still does. Only the
 * staging that was asked last is kept, because whoever changes a statement goes on with the changed ones.
 */
export function bindClearances(
  { measureClearances, readClearances }: Pick<IPasses, "measureClearances" | "readClearances">,
): Pick<IPasses, "measureClearances" | "readClearances"> {
  let known: { readonly ground: IMovementGround; readonly rules: Movement["prepared"]["rules"] } | null = null;
  const on = <Props extends Movement>(props: Props): Props => {
    if (props.ground !== undefined) return props;
    const { prepared, schedule, staging } = props;
    if (
      known === null ||
      known.rules !== prepared.rules ||
      known.ground.schedule !== schedule ||
      !isSame(known.ground.staging, staging)
    )
      known = { ground: prepareMovementGround(props), rules: prepared.rules };
    return { ...props, ground: known.ground };
  };
  function read(props: Movement, need: "stages"): Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds">;
  function read(props: Movement): AutoMovieKinematicsClearanceMeasuring.IReader;
  function read(
    props: Movement,
    need?: "stages",
  ): AutoMovieKinematicsClearanceMeasuring.IReader | Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> {
    return need === undefined ? readClearances(on(props)) : readClearances(on(props), need);
  }
  return {
    measureClearances: (unit, props) => measureClearances(unit, on(props)),
    readClearances: read,
  };
}

/** Whether two stagings differ in nothing that a distance reads beside the movement. */
function isSame(
  one: IAutoMovieResolvedStaging,
  other: IAutoMovieResolvedStaging,
): boolean {
  return one === other || (
    one.staging === other.staging &&
    one.statements === other.statements &&
    one.moments === other.moments &&
    one.bodies.length === other.bodies.length &&
    one.bodies.every((body, number) => {
      const { fixed, from, layers, rig, start, to } = other.bodies[number]!;
      return body.rig === rig && body.fixed === fixed && body.from === from &&
        body.to === to && body.start === start && body.layers === layers;
    })
  );
}
