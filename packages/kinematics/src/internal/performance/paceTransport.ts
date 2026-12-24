import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesPaced as Paced,
  IAutoMovieMotionHumanPhases as Phases,
} from "@automovie/interface";

import type { IPhaseRequest } from "./IPhaseRequest";

/**
 * Time each free movement that states no pace at the performer's own. The pace
 * is read only when such a movement exists, and a performer without one leaves
 * the movement for the phase clock to refuse.
 */
export function paceTransport(
  sequence: IPhaseRequest["sequence"],
  own: () => Context.IData<Paced.IPace> | undefined,
): IPhaseRequest["sequence"] {
  function bind(length: Length): Length;
  function bind(length: Length | undefined): Length | undefined;
  function bind(length: Length | undefined): Length | undefined {
    if (!length || typeof length === "number") return length;
    switch (length.type) {
      case "transport": {
        if (length.pace) return length;
        const pace = own();
        return pace ? { ...length, pace } : length;
      }
      case "longest":
        return {
          ...length,
          of: length.of.map((option) => bind(option)),
        };
      case "part":
        return { ...length, of: bind(length.of) };
      case "split":
        return {
          ...length,
          of: bind(length.of),
          lead: bind(length.lead),
        };
      case "reaction":
        return { ...length, movement: bind(length.movement) };
      case "sided":
        return {
          ...length,
          left: bind(length.left),
          right: bind(length.right),
        };
      case "oneFooted":
        return {
          ...length,
          match: bind(length.match),
          otherwise: bind(length.otherwise),
        };
      case "entered":
        return { ...length, otherwise: bind(length.otherwise) };
      case "action-tempo":
      case "aimed":
      case "anticipation":
      case "at":
      case "beat":
      case "between":
      case "choice":
      case "cycle":
      case "default":
      case "fault":
      case "film":
      case "latency":
      case "operation":
      case "paced":
      case "parameter":
      case "range":
      case "scaled":
      case "scattered":
      case "until":
        return length;
    }
  }
  return {
    ...sequence,
    phases: sequence.phases.map((phase) => ({
      ...phase,
      length: bind(phase.length),
    })),
  };
}

type Length = Context.IData<Phases.Length>;
