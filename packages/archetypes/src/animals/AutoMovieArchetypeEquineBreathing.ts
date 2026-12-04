import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeConvexCell } from "../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "./AutoMovieArchetypeQuadrupedGait";
import { QuadrupedBarrel } from "../internal/quadruped-anatomy/QuadrupedBarrel";
import { QuadrupedCarriage } from "../internal/quadruped-placement/QuadrupedCarriage";

/**
 * An equid's breathing, a layer over any of its rides: the barrel's displayed
 * girth swells and shrinks with each breath and the nostrils flare, the rider's
 * and harness's contacts riding the moving barrel.
 *
 * At the canter and gallop each breath is locked 1:1 to the stride (Lafortuna
 * et al. 1996, J Exp Biol 166:19): the girth is fullest at the left fore's
 * landing, as expiration runs through the forelimbs' stance, so the breath's
 * phase is that hoof's place between its landings, read from the ride's own
 * instants. At other gaits and at a halt the breath runs on its own clock at
 * the rest rate (MSD Veterinary Manual), raised after an authored effort: the
 * rate and the depth start at the effort's peak and fall monotonically on a
 * minimum-jerk curve to the rest values over the effort's recovery time, the
 * clock being the closed-form integral of that rate. The girth swing grows both
 * semi-axes of the barrel's oval by the same length; every part and contact the
 * barrel carries (saddle, girth, harness, rider contacts) moves out with its
 * surface by the same growth, so none separates from it or sinks into it. The
 * nostrils, where the head has them, widen on each breath in proportion to the
 * rate. The depths and the flare are authored.
 */
export namespace AutoMovieArchetypeEquineBreathing {
  /** An effort the horse recovers from. */
  export interface IEffort {
    /** Film second the recovery starts, when the effort ends. */
    from: number;

    /** Seconds the breathing takes to fall back to rest. */
    duration: number;

    /**
     * The breathing rate at the recovery's start, breaths per minute, at least
     * the rest rate.
     */
    rate: number;

    /**
     * The girth swing at the recovery's start, metres of radius, at least the
     * rest depth.
     */
    depth: number;
  }

  /** What the layer is told about the ride. */
  export interface IOptions {
    /** The gait the ride starts in. */
    gait: AutoMovieArchetypeQuadrupedGait.Gait;

    /** The efforts recovered from, not overlapping; none breathes at rest. */
    efforts?: readonly IEffort[];
  }

  /** One second's breath. */
  export interface IBreath {
    /** The cycle's phase in [0, 1), zero at the girth's fullest. */
    phase: number;

    /** Breaths per minute. */
    rate: number;

    /** The girth swing, metres of radius. */
    depth: number;

    /** Whether the breath is locked to the stride. */
    locked: boolean;
  }

  /** The breathing ride. */
  export interface IRide<
    Id extends string,
    D extends string,
  > extends AutoMovieArchetypeRide.IRide<Id, D> {
    /** The breath at a film second. */
    breath(t: number): IBreath;
  }

  /**
   * Layer breathing over an equid's ride.
   *
   * @param animal The equid at rest, as its producer built it.
   * @param ride Any ride of it.
   * @param options The ride's first gait and the efforts.
   * @returns The breathing ride.
   * @throws {AutoMovieArchetypeRefusal} For an effort whose window is not
   *   positive, whose rate or depth is below rest, or that overlaps another.
   */
  export function layer<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
    options: IOptions,
  ): IRide<Id, D> {
    const efforts: readonly IEffort[] = admit(
      animal.archetype,
      options.efforts ?? [],
    );
    const record: AutoMovieArchetypeQuadruped.IRecord =
      AutoMovieArchetypeQuadruped.record(animal);
    const carriers: ReturnType<typeof QuadrupedCarriage.of> =
      QuadrupedCarriage.of(animal, record.species);
    const landings: readonly number[] = ride.instants
      .filter((instant: Instant): boolean => instant.label === "leftForeOn")
      .map((instant: Instant): number => instant.time);
    // Each gait change is parsed once into its time and whether its breath locks 1:1 to the stride at the canter and gallop (Attenburrow 1982; Lafortuna et al. 1996, J Exp Biol 166:19).
    const changes: readonly { time: number; locked: boolean }[] = ride.instants
      .filter((instant: Instant): boolean => instant.label.startsWith("gait:"))
      .map((instant: Instant): { time: number; locked: boolean } => {
        const gait: string = instant.label.split("-")[1]!;
        return {
          time: instant.time,
          locked: gait === "canter" || gait === "gallop",
        };
      });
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
      (part: IAutoMovieModelPart): boolean => NOSTRILS.includes(part.id),
    );
    const carried: readonly boolean[] = animal.parts.map(
      (_part: IAutoMovieModelPart, place: number): boolean =>
        carriers.parts[place] === "trunk",
    );
    const carriedContacts: readonly boolean[] = animal.affordances.map(
      (_contact: IAutoMovieAffordance, place: number): boolean =>
        carriers.contacts[place] === "trunk",
    );

    const clock: (t: number) => IBreath = prepareClock(efforts);

    function breath(t: number): IBreath {
      const change: number = changed(t);
      const locked: boolean =
        change === 0 ? firstLocked : changes[change - 1]!.locked;
      const after: number = landed(t);
      const previous: number | undefined = landings[after - 1];
      const next: number | undefined = landings[after];
      const free: IBreath = clock(t);
      if (locked && previous !== undefined && next !== undefined)
        return {
          phase: (t - previous) / (next - previous),
          rate: 60 / (next - previous),
          depth: Math.max(STRIDE_DEPTH, free.depth),
          locked: true,
        };
      return free;
    }

    function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
      const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
      const now: IBreath = breath(t);
      const full: number = (1 + Math.cos(2 * Math.PI * now.phase)) / 2;
      const growth: number = now.depth * full;
      const flare: number =
        FLARE.widen *
        full *
        Math.min(
          1,
          Math.max(0, (now.rate - REST_RATE) / (FLARE.rate - REST_RATE)),
        );
      const model: AutoMovieArchetype<Id, D> = base.archetype;
      const posedTrunk: IAutoMovieModelPart | undefined = model.parts[trunk];
      const frame: IAutoMovieTransform | null | undefined = posedTrunk?.transform;
      const trunkFrame: IAutoMovieTransform =
        posedTrunk?.id === "trunk" && frame !== null && frame !== undefined
          ? frame
          : QuadrupedBarrel.posed(model, "trunk").frame;
      const source: AutoMovieArchetypeQuadrupedBody.IBarrelPart =
        AutoMovieArchetypeQuadruped.record(model).barrel.trunk;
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
      const section: QuadrupedBarrel.ISection = QuadrupedBarrel.grown(
        source.section,
        growth,
      );
      const cell: AutoMovieArchetypeConvexCell.ICell | null =
        growth === 0
          ? null
          : AutoMovieArchetypeConvexCell.of(
              QuadrupedBarrel.points(section, source.length),
            );
      const parts: IAutoMovieModelPart[] = model.parts.map(
        (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
          if (index === trunk)
            return cell === null ? part : { ...part, geometry: cell.geometry };
          if (nostril[index]!) return widened(part, flare);
          if (carried[index]! && part.transform !== null)
            return { ...part, transform: outward(part.transform) };
          return part;
        },
      );
      const frames: IAutoMovieTransform[] = model.affordances.map(
        (contact: IAutoMovieAffordance, index: number): IAutoMovieTransform =>
          carriedContacts[index]!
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

  /*
   * The free clock's breath: the rest rate raised by the active recovery, its
   * phase the closed-form integral of the rate.
   */
  function prepareClock(
    efforts: readonly IEffort[],
  ): (t: number) => IBreath {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    let completed: number = 0;
    const recoveries: readonly IRecovery[] = efforts.map(
      (effort): IRecovery => {
        const rate: number = effort.rate - REST_RATE;
        const integral: number = rate * effort.duration;
        const recovery: IRecovery = {
          start: effort.from,
          duration: effort.duration,
          rate,
          depth: effort.depth - REST_DEPTH,
          completed,
          integral,
        };
        completed += (integral * 0.5) / 60;
        return recovery;
      },
    );
    const started: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        recoveries.length,
        (index: number): number => recoveries[index]!.start,
      );
    return (t: number): IBreath => {
      let cycles: number = (REST_RATE * t) / 60;
      let rate: number = REST_RATE;
      let depth: number = REST_DEPTH;
      const recovery: IRecovery | undefined = recoveries[started(t) - 1];
      if (recovery !== undefined) {
        const u: number = Math.min(1, (t - recovery.start) / recovery.duration);

        // The integral of 1 - s(u), s the minimum-jerk share 10u³ - 15u⁴ + 6u⁵, is u - (2.5u⁴ - 3u⁵ + u⁶).
        const integral: number = u - (2.5 * u ** 4 - 3 * u ** 5 + u ** 6);
        cycles += recovery.completed;
        cycles += (recovery.integral * integral) / 60;
        if (u < 1) {
          const left: number = 1 - share(u);
          rate += recovery.rate * left;
          depth += recovery.depth * left;
        }
      }
      return { phase: cycles - Math.floor(cycles), rate, depth, locked: false };
    };
  }

  interface IRecovery {
    start: number;
    duration: number;
    rate: number;
    depth: number;
    completed: number;
    integral: number;
  }

  /*
   * A round part, a nostril, with its radius grown by a fraction.
   */
  function widened(
    part: IAutoMovieModelPart,
    fraction: number,
  ): IAutoMovieModelPart {
    if (part.geometry.type !== "primitive" || fraction === 0) return part;
    const shape: IAutoMoviePrimitiveShape = part.geometry.shape;
    if (
      shape.type === "capsule" ||
      shape.type === "cylinder" ||
      shape.type === "sphere"
    )
      return {
        ...part,
        geometry: {
          ...part.geometry,
          shape: { ...shape, radius: shape.radius * (1 + fraction) },
        },
      };
    return part;
  }

  /*
   * Admit the efforts.
   */
  function admit(
    archetype: string,
    efforts: readonly IEffort[],
  ): readonly IEffort[] {
    const sorted: IEffort[] = [...efforts].sort(
      (p: IEffort, q: IEffort): number => p.from - q.from,
    );
    let last: number = -Infinity;
    for (const effort of sorted) {
      const fault: string | null =
        effort.duration <= 0
          ? "a recovery needs a positive window"
          : effort.rate < REST_RATE || effort.depth < REST_DEPTH
            ? `a recovery starts at or above the rest rate ${REST_RATE} per minute and depth ${REST_DEPTH} m`
            : effort.from < last
              ? "recoveries do not overlap"
              : null;
      if (fault !== null)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype,
          axis: "efforts",
          value: effort.from,
          feasible: null,
          reason: fault,
          fix: "Give each effort a positive recovery from at least rest rate and depth, one after another.",
        });
      last = effort.from + effort.duration;
    }
    return sorted;
  }
}

/*
 * A resting adult horse's breathing rate, breaths per minute: the middle of the
 * 8 to 16 the MSD Veterinary Manual gives as normal at rest.
 */
const REST_RATE: number = 12;

/*
 * The barrel's girth swing at rest, metres of radius: authored.
 */
const REST_DEPTH: number = 0.004;

/*
 * The barrel's girth swing in a stride-locked breath, metres of radius:
 * authored.
 */
const STRIDE_DEPTH: number = 0.012;

/*
 * The rate at which the nostrils flare fully on each breath, breaths per
 * minute, and how much a full flare widens them, a fraction of their radius:
 * authored.
 */
const FLARE: Readonly<IFlare> = { rate: 90, widen: 0.6 };

/*
 * The nostrils' part ids.
 */
const NOSTRILS: readonly string[] = ["leftNostril", "rightNostril"];

/*
 * The nostril flare's authored shape.
 */
interface IFlare {
  /*
   * Breaths per minute at which a breath flares the nostrils fully.
   */
  rate: number;

  /*
   * The widening of a full flare, a fraction of the nostril's radius.
   */
  widen: number;
}

/*
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];
