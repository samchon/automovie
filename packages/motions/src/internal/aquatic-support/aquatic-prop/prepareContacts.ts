import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import type { IContact as IAquaticPropContact } from "./IContact";
import type { IWanted as IAquaticPropWanted } from "./IWanted";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { readHumanObjectArticulation } from "../../object-articulation/readHumanObjectArticulation";

/**
 * Prepare the required named affordances of a carrier, read on the carrier's
 * clock. Each world placement composes the contact frame with the prop's
 * current world frame. The frame, the state and the articulation are read
 * once for the moment and shared by every contact. A planner that drives its
 * own articulation supplies those same writer values explicitly at a read, so
 * its endpoints also resolve while the plan is being placed.
 *
 * @param carrier The moving prop.
 * @param wanted The contacts, in the order the reader returns them.
 * @returns The contacts at a moment, in the order of `wanted`.
 */
export function prepareContacts(
  carrier: IAutoMovieMotionHumanPropReader,
  wanted: readonly IAquaticPropWanted[],
): (t: number, driven?: Readonly<Record<string, number>>) => IAquaticPropContact[] {
  const site: IAutoMovieMotionHumanProp["articulateSite"] =
    AutoMovieMotionHumanObject.articulateSite(carrier.prop);
  const resting: readonly IAutoMovieAffordance[] =
    carrier.prop.affordances ?? [];
  const slots: number[] = wanted.map(({ id }: IAquaticPropWanted): number =>
    resting.findIndex(
      (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
    ),
  );
  const moves: (
    | ReturnType<NonNullable<typeof carrier.prop.point>>
    | undefined
  )[] = wanted.map(
    ({
      id,
    }: IAquaticPropWanted):
      | ReturnType<NonNullable<typeof carrier.prop.point>>
      | undefined => carrier.prop.point?.(id),
  );
  return (
    t: number,
    driven?: Readonly<Record<string, number>>,
  ): IAquaticPropContact[] => {
    const frame: IAutoMovieRigidTransform = carrier.frame(t);
    const state: Readonly<Record<string, number>> = carrier.state?.(t) ?? {};
    const articulated: boolean =
      Object.keys(state).length > 0 || driven !== undefined;
    const posed: Readonly<Record<string, number>> | undefined = articulated
      ? { ...state, ...driven }
      : undefined;
    // A projected contact needs only its own moving frame.
    const projected: (IAutoMovieAffordance | undefined)[] = wanted.map(
      ({ id, kind }: IAquaticPropWanted): IAutoMovieAffordance | undefined => {
        const found: IAutoMovieAffordance | undefined =
          posed === undefined
            ? undefined
            : site?.call(carrier.prop, id, posed);
        return found?.id === id && found.kind === kind ? found : undefined;
      },
    );
    // Read the full posed contacts once for an opaque provider or to
    // explain a refusal.
    const all: readonly IAutoMovieAffordance[] =
      (posed !== undefined && projected.includes(undefined) && carrier.prop.articulate !== undefined
        ? readHumanObjectArticulation(carrier.prop, posed).value.affordances
        : undefined) ?? resting;
    return wanted.map(({ id, kind }: IAquaticPropWanted, i: number): IAquaticPropContact => {
      const affordance: IAutoMovieAffordance | undefined =
        projected[i] ?? all[slots[i]!];
      if (affordance?.kind !== kind)
        throw createHumanMotionAbort({
          kind: "affordance",
          axis: "support",
          value: `${carrier.prop.subject}.${id}`,
          feasible: {
            kind: "alternatives",
            values: all.filter((a) => a.kind === kind).map((a) => a.id),
          },
          reason: `this crew station requires a ${kind} contact at ${id}`,
          fix: "register a craft or prop with the named station contact",
        });
      const placed = articulated ? undefined : moves[i]?.(t, state);
      return {
        affordance,
        world: {
          translation:
            placed?.point ??
            AutoMovieEngineVector3.add(
              frame.position,
              AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                affordance.frame.translation,
              ),
            ),
          rotation:
            placed?.rotation ??
            AutoMovieEngineQuaternion.multiply(
              frame.rotation,
              affordance.frame.rotation,
            ),
        },
      };
    });
  };
}
