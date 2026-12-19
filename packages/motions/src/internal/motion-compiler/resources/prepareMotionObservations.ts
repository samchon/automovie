import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionTransformChannel,
} from "@automovie/interface";

import type { IMotionAccess } from "./IMotionAccess";
import type { IMotionBoundResources } from "./IMotionBoundResources";
import type { IMotionObservation } from "./IMotionObservation";
import type { IMotionObservations } from "./IMotionObservations";
import type { IMotionResources } from "./IMotionResources";
import { bindMotionResources } from "./bindMotionResources";

/**
 * Keep observation identities local to one block activation. The enclosing
 * run allocates distinct identifiers across blocks and repeat iterations.
 * Operand records are strictly opaque keys. No live property or environment
 * lookup may be introduced to complete a trace.
 */
export function prepareMotionObservations(
  generation: number,
  allocate: () => number,
): IMotionObservations {
  // An input token interns to one identity for the activation, as Salsa's
  // interner returns the existing `Id` for a key it already holds
  // (salsa-rs/salsa, MIT or Apache-2.0, `src/interned.rs`
  // `IngredientImpl::intern_id`); the activation holds the table.
  const identities: Map<object, number> = new Map();
  const inputs: Map<string, IMotionObservation> = new Map();
  const slots: Map<number, IMotionObservation> = new Map();
  let inactive: Map<number, "miss" | "refused"> | undefined;

  function input(
    name: string,
    token: object,
    version: number = generation,
  ): void {
    let identity: number | undefined = identities.get(token);
    if (identity === undefined) {
      identity = allocate();
      identities.set(token, identity);
    }
    inputs.set(name, { identity, generation: version });
  }

  function read(slot: number): IMotionObservation | undefined {
    return slots.get(slot);
  }

  function forward(
    name: string,
    source: IMotionObservation | undefined,
    cut?: number,
  ): void {
    if (source === undefined) inputs.delete(name);
    else inputs.set(name, cut === undefined ? source : { ...source, cut });
  }

  function result(
    slot: number,
    version: number = generation,
    interval?: IAutoMovieMotionInterval,
    instant?: number,
    channel?: IAutoMovieMotionTransformChannel,
  ): void {
    // A domain branch can supply richer evidence before the common exit.
    // A reached slot has a single result in this activation.
    if (slots.has(slot)) return;
    slots.set(slot, {
      identity: allocate(),
      generation: version,
      ...(interval !== undefined && { interval }),
      ...(instant !== undefined && { instant }),
      ...(channel !== undefined && { channel }),
    });
  }

  function miss(slot: number): void {
    (inactive ??= new Map()).set(slot, "miss");
  }

  function refuse(slot: number): void {
    (inactive ??= new Map()).set(slot, "refused");
  }

  function bind(
    resources: IMotionResources,
    slot: number,
  ): IMotionBoundResources {
    return bindMotionResources(resources, (
      access: IMotionAccess,
    ): IMotionObservation | null | undefined => {
      if ((access.type === "input" || access.type === "slot") && access.guard) {
        const state: "miss" | "refused" | undefined = inactive?.get(access.guard.slot);
        if (
          state === "refused" || (state === "miss" && access.guard.type === "impact")
        )
          return null;
        if (!slots.has(access.guard.slot)) return undefined;
      }
      switch (access.type) {
        case "slot":
          return slots.get(access.slot);
        case "input":
          return inputs.get(access.name);
        case "channel":
        case "result":
          return slots.get(slot);
      }
    });
  }

  return { input, read, forward, result, miss, refuse, bind };
}
