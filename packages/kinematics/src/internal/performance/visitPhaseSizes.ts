import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieMotionHumanPhases as Phases,
} from "@automovie/interface";

import type { IPhaseRequest } from "./IPhaseRequest";

/** Visit the inputs of phases without a bound replacement. */
export function visitPhaseSizes(
  sequence: IPhaseRequest["sequence"],
  lengths: Readonly<Partial<Record<string, number>>> | undefined,
  { need, reference, side, operation, choose, entered }: IVisitors,
): void {
  function visit(length?: Context.IData<Phases.Length>): void {
    if (!length || typeof length === "number") return;
    if (choose && (length.type === "sided" || length.type === "oneFooted")) {
      visit(choose(length));
      return;
    }
    switch (length.type) {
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
      case "latency":
      case "paced":
      case "parameter":
      case "range":
      case "scattered":
      case "transport":
        return;
      case "operation":
        operation?.(length);
        break;
      case "scaled":
        if (length.duration > 0) need?.(length.by);
        break;
      case "longest":
        length.of.forEach(visit);
        break;
      case "part":
        visit(length.of);
        visit(length.share);
        break;
      case "split":
        visit(length.of);
        visit(length.lead);
        break;
      case "sided":
        side?.(length.by);
        if (length.by.type === "incoming") reference?.(length.by.against);
        visit(length.left);
        visit(length.right);
        break;
      case "oneFooted":
        visit(length.match);
        visit(length.otherwise);
        break;
      case "reaction":
        reference?.(length.against);
        visit(length.movement);
        break;
      case "film":
        visit(length.before);
        break;
      case "until":
        reference?.(length.against);
        visit(length.before);
        visit(length.after);
        break;
      case "entered": {
        visit(length.otherwise);
        if (entered) {
          visit(entered(length));
          break;
        }
        const { interval } = length;
        if (typeof interval === "object" && "limb" in interval) {
          side?.(interval.side);
          if (interval.side.type === "incoming")
            reference?.(interval.side.against);
          visit(interval.same);
          visit(interval.alternating);
        } else visit(interval);
      }
    }
  }
  for (const { name, length } of sequence.phases)
    if (
      !lengths ||
      !Object.hasOwn(lengths, name) ||
      lengths[name] === undefined
    )
      visit(length);
}

type Length = Context.IData<Phases.Length>;

interface IVisitors {
  need?(by: IAutoMovieMotionHumanPhasesScaled["by"]): void;
  reference?(key: Performance.IActionKey): void;
  side?(rule: Context.IData<IAutoMovieMotionHumanSideRule>): void;
  operation?(length: Extract<Length, { type: "operation" }>): void;
  entered?(length: Extract<Length, { type: "entered" }>): Length | undefined;
  choose?(
    length: Extract<Length, { type: "sided" | "oneFooted" }>,
  ): Length | undefined;
}
