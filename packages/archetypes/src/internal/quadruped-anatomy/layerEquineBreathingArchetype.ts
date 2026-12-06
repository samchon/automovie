import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { QuadrupedRecord } from "../quadruped-placement/QuadrupedRecord";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquineBreathing } from "../../animals/AutoMovieArchetypeEquineBreathing";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import { EQUINE_BREATHING_FLARE } from "./EQUINE_BREATHING_FLARE";
import { EQUINE_BREATHING_NOSTRILS } from "./EQUINE_BREATHING_NOSTRILS";
import { EQUINE_BREATHING_REST_RATE } from "./EQUINE_BREATHING_REST_RATE";
import { EQUINE_BREATHING_STRIDE_DEPTH } from "./EQUINE_BREATHING_STRIDE_DEPTH";
import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import { admitEquineBreathing } from "./admitEquineBreathing";
import { grownQuadrupedBarrel } from "./grownQuadrupedBarrel";
import { pointsQuadrupedBarrel } from "./pointsQuadrupedBarrel";
import { posedQuadrupedBarrel } from "./posedQuadrupedBarrel";
import { prepareClockEquineBreathing } from "./prepareClockEquineBreathing";
import { widenedEquineBreathing } from "./widenedEquineBreathing";

/** Layer breathing over an equid's ride. */
export function layerEquineBreathingArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  options: AutoMovieArchetypeEquineBreathing.IOptions,
): AutoMovieArchetypeEquineBreathing.IRide<Id, D> {
  const efforts: readonly AutoMovieArchetypeEquineBreathing.IEffort[] =
    admitEquineBreathing(animal.archetype, options.efforts ?? []);
  const record: AutoMovieArchetypeQuadruped.IRecord =
    QuadrupedRecord(animal);
  const carriers: ReturnType<typeof ofQuadrupedCarriage> =
    ofQuadrupedCarriage(animal, record.species);
  const landings: readonly number[] = ride.instants
    .filter(
      (instant: AutoMovieArchetypeRide.IRideInstant): boolean =>
        instant.label === "leftForeOn",
    )
    .map(
      (instant: AutoMovieArchetypeRide.IRideInstant): number => instant.time,
    );
  // Each gait change is parsed once into its time and whether its breath locks 1:1 to the stride at the canter and gallop (Attenburrow 1982; Lafortuna et al. 1996, J Exp Biol 166:19).
  const changes: readonly { time: number; locked: boolean }[] = ride.instants
    .filter((instant: AutoMovieArchetypeRide.IRideInstant): boolean =>
      instant.label.startsWith("gait:"),
    )
    .map(
      (
        instant: AutoMovieArchetypeRide.IRideInstant,
      ): { time: number; locked: boolean } => {
        const gait: string | undefined = instant.label.split("-")[1];
        return {
          time: instant.time,
          locked: gait === "canter" || gait === "gallop",
        };
      },
    );
  const firstLocked: boolean =
    options.gait === "canter" || options.gait === "gallop";
  const changed: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      changes.length,
      (index: number): number => changes[index]!.time,
    );
  const landed: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      landings.length,
      (index: number): number => landings[index]!,
    );

  // The trunk, the nostrils and each part and contact the trunk carries, by place.
  const trunk: number = animal.parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === "trunk",
  );
  const nostril: readonly boolean[] = animal.parts.map(
    (part: IAutoMovieModelPart): boolean =>
      EQUINE_BREATHING_NOSTRILS.includes(part.id),
  );
  const carried: readonly boolean[] = animal.parts.map(
    (_part: IAutoMovieModelPart, place: number): boolean =>
      carriers.parts[place] === "trunk",
  );
  const carriedContacts: readonly boolean[] = animal.affordances.map(
    (_contact: IAutoMovieAffordance, place: number): boolean =>
      carriers.contacts[place] === "trunk",
  );

  const clock: (t: number) => AutoMovieArchetypeEquineBreathing.IBreath =
    prepareClockEquineBreathing(efforts);

  function breath(t: number): AutoMovieArchetypeEquineBreathing.IBreath {
    const last: { time: number; locked: boolean } | undefined =
      changes[changed(t) - 1];
    const locked: boolean = last === undefined ? firstLocked : last.locked;
    const after: number = landed(t);
    const previous: number | undefined = landings[after - 1];
    const next: number | undefined = landings[after];
    const free: AutoMovieArchetypeEquineBreathing.IBreath = clock(t);
    if (locked && previous !== undefined && next !== undefined)
      return {
        phase: (t - previous) / (next - previous),
        rate: 60 / (next - previous),
        depth: Math.max(EQUINE_BREATHING_STRIDE_DEPTH, free.depth),
        locked: true,
      };
    return free;
  }

  function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
    const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
    const now: AutoMovieArchetypeEquineBreathing.IBreath = breath(t);
    const full: number = (1 + Math.cos(2 * Math.PI * now.phase)) / 2;
    const growth: number = now.depth * full;
    const flare: number =
      EQUINE_BREATHING_FLARE.widen *
      full *
      Math.min(
        1,
        Math.max(
          0,
          (now.rate - EQUINE_BREATHING_REST_RATE) /
            (EQUINE_BREATHING_FLARE.rate - EQUINE_BREATHING_REST_RATE),
        ),
      );
    const model: AutoMovieArchetype<Id, D> = base.archetype;
    const posedTrunk: IAutoMovieModelPart | undefined = model.parts[trunk];
    const frame: IAutoMovieTransform | null | undefined = posedTrunk?.transform;
    const trunkFrame: IAutoMovieTransform =
      posedTrunk?.id === "trunk" && frame !== null && frame !== undefined
        ? frame
        : posedQuadrupedBarrel(model, "trunk").frame;
    const source: AutoMovieArchetypeQuadrupedBody.IBarrelPart =
      QuadrupedRecord(model).barrel.trunk;
    const centre: IAutoMovieVector3 = trunkFrame.translation;
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      trunkFrame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    function outward(frame: IAutoMovieTransform): IAutoMovieTransform {
      const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frame.translation,
        centre,
      );
      const radial: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        from,
        axis,
        -AutoMovieEngineVector3.dot(from, axis),
      );
      const length: number = AutoMovieEngineVector3.length(radial);
      return length < 1e-9
        ? AutoMovieArchetypeFrame.copy(frame)
        : {
            ...frame,
            translation: AutoMovieEngineVector3.addScaled(
              frame.translation,
              radial,
              growth / length,
            ),
          };
    }
    // The barrel swells by the growth on both semi-axes; the grown section is published and its cell replaces the rest one, so the drawn and physical solid and every reader stay one.
    const section: IQuadrupedBarrelSection = grownQuadrupedBarrel(
      source.section,
      growth,
    );
    const cell: AutoMovieArchetypeConvexCell.ICell | null =
      growth === 0
        ? null
        : AutoMovieArchetypeConvexCell.of(
            pointsQuadrupedBarrel(section, source.length),
          );
    const parts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
        if (index === trunk)
          return cell === null ? part : { ...part, geometry: cell.geometry };
        if (nostril[index] === true)
          return widenedEquineBreathing(part, flare);
        if (carried[index] === true && part.transform !== null)
          return { ...part, transform: outward(part.transform) };
        return part;
      },
    );
    const frames: IAutoMovieTransform[] = model.affordances.map(
      (contact: IAutoMovieAffordance, index: number): IAutoMovieTransform =>
        carriedContacts[index] === true
          ? outward(contact.frame)
          : AutoMovieArchetypeFrame.copy(contact.frame),
    );
    return {
      ...base,
      archetype: model.reposed(
        parts,
        frames,
        cell === null
          ? undefined
          : {
              record: {
                ...record,
                barrel: {
                  ...record.barrel,
                  trunk: { ...record.barrel.trunk, section },
                },
              },
              cells: new Map([["trunk", cell]]),
            },
      ),
    };
  }
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants: ride.instants,
    at,
    breath,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}
