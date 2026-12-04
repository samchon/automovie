import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieAffordance,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTrampoline,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { motionClock } from "../../internal/phase-clock/motionClock";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { ExerciseKey } from "./ExerciseKey";

/*
 * Bouncing on a trampoline.
 *
 * The bed is a non-linear spring, `F = K1 x + K3 x^3` (Jaques, The mechanics of
 * the contact phase in trampolining, 2008, finds the trampoline acts as such a
 * spring; `K1` and `K3` are provisional until that relation is read). At each
 * contact the bed deflects until it has taken the jumper's energy, `m g (h + x)
 * = K1 x^2 / 2 + K3 x^4 / 4` for a fall from `h` above the bed, and returns it
 * less a share (`KEEP` of the energy), the legs adding `PUSH` metres of apex a
 * contact. So the apexes build from a standing push toward the authored apex
 * and hold it; an apex beyond the height the push can sustain, `PUSH / (1 -
 * KEEP)`, is refused with it. The feet ride the bed down and up on a quarter
 * sine each way, matching the touchdown and take-off speeds; the flights are
 * ballistic between. At each apex the body takes the asked shape and opens
 * again by the landing; the arms swing up through the flight. The last landing
 * is killed: the bed absorbs it and the jumper stands at rest.
 *
 * Not yet: the seat, front and back drops, salti between bounces, and the bed's
 * deflection published as an articulation for the renderer.
 *
 * Events: `takeoff{k}`, `apex{k}`, `touchdown{k}`, `relax`.
 */
export namespace trampolineBounce {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "trampolineBounce";

  /*
   * Cancel table: once killed, into standing.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "trampolineBounce", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * The bed's linear stiffness, newtons per metre (provisional).
   */
  export const K1: number = 5000;

  /*
   * The bed's cubic stiffness, newtons per cubic metre (provisional).
   */
  export const K3: number = 40000;

  /*
   * The share of the energy the bed returns (provisional).
   */
  export const KEEP: number = 0.9;

  /*
   * The apex the legs add at a contact, metres (provisional).
   */
  export const PUSH: number = 0.35;

  /*
   * The standing push's deflection of the bed, metres (provisional).
   */
  export const SINK: number = 0.12;

  /*
   * The knees' give at the bed's lowest, a share of the stature (provisional).
   */
  export const GIVE: number = 0.03;

  /*
   * The shapes held at the apex: hip flexion, knee flexion and leg spread,
   * degrees (provisional).
   */
  export const SHAPES: Readonly<
    Record<
      IAutoMovieMotionHumanTrampoline.Shape,
      IAutoMovieMotionHumanExerciseKey.ILimb
    >
  > = {
    straight: { hip: 0, knee: 0 },
    tuck: { hip: 110, knee: 120 },
    pike: { hip: 100, knee: 0 },
    straddle: { hip: 90, knee: 0, spread: 45 },
  };

  /*
   * The bed's deflection that takes a fall: the root of the energy balance.
   * Parameter mass: The jumper's mass, kilograms.
   * Parameter fall: The height fallen from above the bed, metres.
   * Returns: Metres.
   */
  export function deflection(mass: number, fall: number): number {
    const g: number = AutoMovieEngineGravity.STANDARD;
    let x: number = Math.sqrt((2 * mass * g * Math.max(fall, 0.01)) / K1);
    for (let i: number = 0; i < 40; i++) {
      const f: number =
        (K1 * x * x) / 2 + (K3 * x ** 4) / 4 - mass * g * (fall + x);
      const d: number = K1 * x + K3 * x ** 3 - mass * g;
      const next: number = x - f / d;
      if (Math.abs(next - x) < 1e-9) return next;
      x = next;
    }
    return x;
  }

  /*
   * Plan a bounce routine.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the bed is missing, the jumper is not on it,
   * the count is not a positive whole number, or the apex exceeds what the
   * push sustains.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTrampoline.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanTrampoline.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const mass: number = body.profile.mass;
    const bounces: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "bounces",
      p.bounces ?? 4,
    );
    const apex: number = p.apex ?? 1;
    AutoMovieMotionHumanRefusal.Bound.above("apex", apex, 0, "m");
    const sustained: number = PUSH / (1 - KEEP);
    if (apex > sustained)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "apex",
        value: apex,
        feasible: { kind: "range", minimum: 0, maximum: sustained, unit: "m" },
        reason: `an apex of ${apex} m is beyond the ${sustained.toFixed(2)} m the legs' push can sustain`,
        fix: `bounce at most ${sustained.toFixed(2)} m high`,
      });

    // The bed's top under the jumper.
    bedTop(context, p.on);

    // The apexes: built from a standing push toward the authored one.
    const heights: number[] = [];
    let h: number = 0;
    for (let k: number = 0; k < bounces; k++) {
      h = Math.min(apex, KEEP * h + PUSH);
      heights.push(h);
    }

    // The phases: the standing push, then for each flight its contact
    // after, the last one killed.
    const phases: IPhase[] = [];
    const instants: IAutoMovieMotionClockInstant[] = [];
    let cursor: number = 0;
    const up0: number = Math.sqrt(2 * g * heights[0]!);
    const pushed: number = 0.3 + (Math.PI / 2) * (SINK / up0);
    phases.push({
      kind: "push",
      start: cursor,
      end: cursor + pushed,
      depth: SINK,
      down: 0.3,
      inSpeed: 0,
      outSpeed: up0,
    });
    cursor += pushed;
    for (let k: number = 0; k < bounces; k++) {
      const height: number = heights[k]!;
      const speed: number = Math.sqrt(2 * g * height);
      const flight: number = (2 * speed) / g;
      instants.push({ name: `takeoff${k + 1}`, time: cursor });
      instants.push({ name: `apex${k + 1}`, time: cursor + flight / 2 });
      phases.push({
        kind: "flight",
        start: cursor,
        end: cursor + flight,
        depth: height,
        down: 0,
        inSpeed: speed,
        outSpeed: speed,
      });
      cursor += flight;
      instants.push({ name: `touchdown${k + 1}`, time: cursor });
      const x: number = deflection(mass, height);
      const last: boolean = k === bounces - 1;
      const out: number = last ? 0 : Math.sqrt(2 * g * heights[k + 1]!);
      const down: number = (Math.PI / 2) * (x / speed);
      const rise: number = last ? 0.6 : (Math.PI / 2) * (x / out);
      phases.push({
        kind: last ? "kill" : "contact",
        start: cursor,
        end: cursor + down + rise,
        depth: x,
        down,
        inSpeed: speed,
        outSpeed: out,
      });
      cursor += down + rise;
    }
    const duration: number = cursor + 0.2;
    instants.push({ name: "relax", time: cursor });

    const final: IPhase = phases[phases.length - 1]!;
    // Each phase with the furthest end reached so far: adjacent ends can differ
    // by roundoff when a flight is very short.
    const spans: ISpan[] = [];
    let furthest: number = 0;
    for (const phase of phases) {
      furthest = Math.max(furthest, phase.end);
      spans.push({ phase, end: furthest });
    }
    const firstAtOrAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        spans.length,
        (i: number): number => spans[i]!.end,
      );
    function phaseAt(t: number): IPhase {
      const index: number = firstAtOrAfter(t);
      const phase: IPhase | undefined = spans[index]?.phase;
      // The earlier phase owns a shared endpoint. A gap still uses the
      // final phase, as do samples outside the authored spans.
      return phase !== undefined && t >= phase.start ? phase : final;
    }
    // The feet's height above the bed's rest at a second.
    function feet(ph: IPhase, t: number): number {
      const u: number = Math.max(0, Math.min(ph.end - ph.start, t - ph.start));
      if (t > final.end) return 0;
      if (ph.kind === "flight") return ph.inSpeed * u - 0.5 * g * u * u;
      if (ph.kind === "push")
        return u <= ph.down
          ? -ph.depth * 0.5 * (1 - Math.cos((Math.PI * u) / ph.down))
          : -ph.depth * Math.cos(((u - ph.down) * ph.outSpeed) / ph.depth);
      if (u <= ph.down)
        return -ph.depth * Math.sin((u * ph.inSpeed) / ph.depth);
      const v: number = u - ph.down;
      if (ph.kind === "kill") {
        const w: number = Math.min(1, v / (ph.end - ph.start - ph.down));
        return -ph.depth * 0.5 * (1 + Math.cos(Math.PI * w));
      }
      return -ph.depth * Math.cos((v * ph.outSpeed) / ph.depth);
    }
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const standingHips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.root,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(entry), rest),
    );
    const shape: IAutoMovieMotionHumanExerciseKey.ILimb =
      SHAPES[p.shape ?? "straight"];
    const contacts: IAutoMovieMotionHumanContactWindow[] = [];
    for (const ph of phases)
      if (ph.kind !== "flight")
        for (const side of ["left", "right"] as const)
          contacts.push({
            part: side === "left" ? "leftFoot" : "rightFoot",
            kind: "bear",
            start: ph.start / duration,
            end: (ph.kind === "kill" ? duration : ph.end) / duration,
            support: { kind: "prop", subject: p.on },
          });
    const keyed: ReturnType<typeof ExerciseKey.prepareFrom> =
      ExerciseKey.prepareFrom(body);
    const towards: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareToward>
    > = {
      left: prepareToward(body, "left"),
      right: prepareToward(body, "right"),
    };
    const goalOf: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanLegGoal>
    > = {
      left: prepareHumanLegGoal(body, "left"),
      right: prepareHumanLegGoal(body, "right"),
    };
    const writer: IAutoMovieMotionHumanPrimitive = {
      channels: ["root", "trunk", "leftArm", "rightArm", "leftLeg", "rightLeg"],
      reads: ["root"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const phase: IPhase = phaseAt(t);
        const onBed: boolean = phase.kind !== "flight";
        const lift: number = feet(phase, t);
        // The flight shape peaks at the apex. On the bed the knees give by
        // the share of the contact's full deflection.
        const air: number = onBed
          ? 0
          : Math.sin((Math.PI * (t - phase.start)) / (phase.end - phase.start));
        const give: number =
          !onBed || t > final.end
            ? 0
            : Math.min(1, -lift / Math.max(1e-9, phase.depth));
        const key: IAutoMovieMotionHumanExerciseKey.IKey = keyed(
          {},
          {
            shoulder: 30 + 120 * air,
            raise: 10,
            elbow: 10,
            hip: (shape.hip ?? 0) * air,
            knee: (shape.knee ?? 0) * air,
            spread: (shape.spread ?? 0) * air,
          },
        );
        const hips: IAutoMovieVector3 = {
          x: standingHips.x,
          y: standingHips.y + lift - GIVE * body.measure.stature * give,
          z: standingHips.z,
        };
        const turned: IAutoMovieMotionHumanPosture = {
          ...posture,
          joints: { ...posture.joints, ...key.joints },
        };
        const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          hips,
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(turned),
            rest,
          ),
        );
        // The feet ride the bed on it; in the air each foot leaves the bed's
        // place for where the shape's joints carry it as the shape comes in
        // (`air`), so the take-off and the landing meet the bed's goal.
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...turned.limbs,
          leftLeg: undefined,
          rightLeg: undefined,
        };
        const free: IAutoMovieMotionHumanPosture = { ...turned, root, limbs };
        for (const side of ["left", "right"] as const) {
          const stand: IAutoMovieMotionHumanFoot.IPlacement =
            context.entry.feet[side];
          const bed: IAutoMovieMotionHumanFoot.IPlacement = {
            ankle: { ...stand.ankle, y: stand.ankle.y + lift },
            rotation: stand.rotation,
          };
          limbs[side === "left" ? "leftLeg" : "rightLeg"] = goalOf[side](
            { ...turned, root },
            onBed ? bed : towards[side](bed, free, air),
            onBed,
          );
        }
        return { ...turned, root, limbs };
      },
    };
    return composeMotionHumanAction({
      base: humanBaseStill(duration, entry, contacts),
      clock: motionClock(duration, instants),
      primitives: [writer],
    });
  }

  /*
   * A foot's placement in the air: from the bed's place toward where the
   * shape's joints carry it, by how far the shape has come in.
   */
  function prepareToward(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    bed: IAutoMovieMotionHumanFoot.IPlacement,
    shaped: IAutoMovieMotionHumanPosture,
    air: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement {
    const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      [side === "left" ? "leftFoot" : "rightFoot"],
    );
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const index: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot;
    return (
      bed: IAutoMovieMotionHumanFoot.IPlacement,
      shaped: IAutoMovieMotionHumanPosture,
      air: number,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      const free: IAutoMovieResolvedBone = bonesOf(resolve(shaped).pose)[
        index
      ]!;
      return {
        ankle: AutoMovieEngineVector3.prepareLerp(
          bed.ankle,
          free.worldPosition,
        )(air),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          bed.rotation,
          free.worldRotation,
        )(air),
      };
    };
  }
  /*
   * A phase and the furthest second the phases reach through it.
   */
  interface ISpan {
    phase: IPhase;
    end: number;
  }

  /*
   * One phase of the routine.
   */
  interface IPhase {
    /*
     * What it is.
     */
    kind: Phase;

    /*
     * Its first and last action seconds.
     */
    start: number;
    end: number;

    /*
     * A contact's deflection, metres, or a flight's apex.
     */
    depth: number;

    /*
     * A contact's seconds going down.
     */
    down: number;

    /*
     * The speed it is entered at and left at, metres per second.
     */
    inSpeed: number;
    outSpeed: number;
  }

  /*
   * A phase's kind: the standing push, a flight, a contact, the killed landing.
   */
  type Phase = "push" | "flight" | "contact" | "kill";

  /*
   * The bed's top, checked under the jumper's feet.
   */
  function bedTop(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTrampoline.IParams>,
    subject: string,
  ): number {
    const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const placed: IAutoMovieRigidTransform = read.frame(context.offset);
    const found: IAutoMovieAffordance | undefined = (
      read.prop.affordances ?? []
    ).find((a: IAutoMovieAffordance): boolean => a.id === "bed");
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "on",
        value: subject,
        reason: `${subject} declares no bed`,
        fix: "bounce on a trampoline that declares its bed",
      });
    const top: number = AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        found.frame.translation,
      ),
    ).y;
    const ankle: number =
      context.body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
    const off: number = Math.abs(context.entry.feet.left.ankle.y - ankle - top);
    if (off > 0.06)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "on",
        value: subject,
        reason: `the feet stand ${(off * 1000).toFixed(0)} mm off the bed`,
        fix: "stand on the bed before bouncing",
      });
    return top;
  }
}
