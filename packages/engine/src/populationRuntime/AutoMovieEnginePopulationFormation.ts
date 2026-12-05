import {
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationDesign,
  IAutoMovieFormationLayout,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
  type IAutoMovieFormationBounds,
  type IAutoMovieFormationCadenceSegment,
  type IAutoMovieFormationGroundRelief,
  type IAutoMovieFormationGrounding,
  type IAutoMovieFormationLodInput,
  type IAutoMovieFormationLodSelection,
  type IAutoMovieFormationMotionState,
  type IAutoMovieFormationPlacement,
  type IAutoMovieFormationReform,
  type IAutoMovieFormationSlot,
  type IAutoMovieFormationSlotPlacement,
  type IAutoMovieFormationSlotRecord,
  type IAutoMovieFormationStageMarkSet,
  type IAutoMovieGroundQueryPoint,
  type IAutoMoviePlaceFormationSlot,
  type IAutoMovieSampledFormationMotion,
  type IAutoMovieTransform,
} from "@automovie/interface";

import { IAutoMovieEngineIdentityFormationSlotState } from "../constants/IAutoMovieEngineIdentityFormationSlotState";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineEnvelope } from "../motion/AutoMovieEngineEnvelope";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { prepareReadGroundHeight } from "../internal/world-surface-height/prepareReadGroundHeight";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { UP } from "../internal/vectors/vector3/UP";

/** Public operations for Auto Movie Engine Population Formation. */
export namespace AutoMovieEnginePopulationFormation {
  /**
   * Turn a level-stage mark sheet into ordinary sparse member-motion cues.
   *
   * Supply the fixed design with its admitted layout. Sets must be in
   * chronological order with no overlap. Marks use the design's local axes and
   * absolute coordinates from its anchor, including when the unit has a nonzero
   * heading or consists of blocks. The compiler returns ordinary slot cues for
   * the shot's `formationSlotMotions`; shot admission still owns duration, cue
   * limits, numeric bounds and coexistence with other source tracks. Use a
   * fixed unit layout and spacing for the named marks to describe exact
   * destinations. This compiles root placement. Existing gait and shot
   * clearance checks retain ownership of foot motion and clearance.
   *
   * @param design The admitted formation design that owns the named slots.
   * @param sets Chronological assignments in shot-local seconds.
   * @returns Fresh member cue records in set and mark order.
   * @throws {RangeError} If the sets have conflicting intervals or IDs, a set
   *   is empty, or a slot is repeated, promoted, or outside the safe integer
   *   range `[0, design.count)`.
   */
  export function compileFormationStageMarks(
    design: IAutoMovieFormationDesign,
    sets: readonly IAutoMovieFormationStageMarkSet[],
  ): IAutoMovieFormationSlotMotion[] {
    const local: IAutoMovieFormationPlacement = {
      id: design.id,
      count: design.count,
      layout: design.layout,
      blocks: design.blocks,
      seed: design.seed,
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
    };
    const heroes: Set<number> = new Set(
      design.heroOverrides.map((hero) => hero.slot),
    );
    const slots: Map<number, ICompileFormationStageMarksSlotsEntry> = new Map();
    const ids: Set<string> = new Set();
    const motions: IAutoMovieFormationSlotMotion[] = [];
    const place = prepareFormationSlotPosition(local);
    let end: number = 0;
    for (const set of sets) {
      if (ids.has(set.id))
        throw new RangeError("Formation stage mark set ids must be unique.");
      ids.add(set.id);
      const duration: number = set.end - set.start;
      if (set.start < end || duration <= 0)
        throw new RangeError(
          `Stage marks "${set.id}" must have a positive interval starting at or after ${end}s.`,
        );
      end = set.end;
      if (set.marks.length === 0)
        throw new RangeError(`Stage marks "${set.id}" must assign a slot.`);

      const assigned: Set<number> = new Set();
      for (const mark of set.marks) {
        if (assigned.has(mark.slot) || heroes.has(mark.slot))
          throw new RangeError(
            `Stage marks "${set.id}" must name anonymous slot ${mark.slot} only once.`,
          );
        assigned.add(mark.slot);
        const previous = slots.get(mark.slot);
        const origin: IAutoMovieVector3 =
          previous?.rest ?? place(mark.slot);
        const before: IAutoMovieFormationSlotState =
          previous?.target ?? IAutoMovieEngineIdentityFormationSlotState;
        const to: IAutoMovieFormationSlotState = {
          present: true,
          offset: { x: mark.lateral - origin.x, y: 0, z: mark.depth - origin.z },
          facingOffsetDeg: mark.facingOffsetDeg ?? before.facingOffsetDeg,
        };
        motions.push({
          id: `${set.id}.slot.${mark.slot}`,
          formation: design.id,
          slots: [mark.slot],
          start: set.start,
          end: set.end,
          from: { ...before, offset: { ...before.offset } },
          to,
          easing: set.easing ?? "linear",
        });
        slots.set(mark.slot, { rest: origin, target: to });
      }
    }
    return motions;
  }

  /**
   * Compose a promoted hero's source-authored node transform with formation
   * placement and motion.
   *
   * Translation keeps authored node/object-motion displacement relative to the
   * builder-owned hero slot. Rotation applies the current formation facing
   * before the authored rotation relative to that slot, while scale remains
   * source-owned.
   *
   * Exactly: translation is the slot position carried through the sampled
   * formation state by {@link prepareTransformFormationPoint}, plus `source.translation
   * - base.translation`, and rotation is a yaw of `baseFacingDeg +
   * motion.facingOffsetDeg` degrees about +Y applied after
   * `inverse(base.rotation) * source.rotation`. The authored displacement is
   * added in world axes, so it is neither turned by the formation's facing nor
   * scaled by its spacing. Units are metres and degrees. Geometry measurement
   * and the viewer's instanced formation both place heroes through here.
   *
   * @param base Builder-owned hero slot transform in the designed formation.
   * @param source Authored node transform at the sampled time.
   * @param anchor Formation anchor the slot is laid out around.
   * @param motion Sampled formation state: translation, facing offset and
   *   spacing scale.
   * @param baseFacingDeg Designed formation heading in degrees, default 0.
   * @returns A new world transform for the promoted hero.
   */
  export function prepareComposeFormationHeroTransform(
    base: IAutoMovieTransform,
    anchor: IAutoMovieVector3,
    baseFacingDeg: number = 0,
  ): (
    source: IAutoMovieTransform,
    motion: IAutoMovieFormationMotionState,
  ) => IAutoMovieTransform {
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const place = prepareTransformFormationPoint(
      base.translation,
      anchor,
      baseFacingDeg,
    );
    const inverse = AutoMovieEngineQuaternion.inverse(base.rotation);
    return (source, motion): IAutoMovieTransform => ({
      translation: AutoMovieEngineVector3.add(
        place(motion),
        AutoMovieEngineVector3.subtract(source.translation, base.translation),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        turn(baseFacingDeg + motion.facingOffsetDeg),
        AutoMovieEngineQuaternion.multiply(inverse, source.rotation),
      ),
      scale: { ...source.scale },
    });
  }

  /**
   * Cut one unit's cue sequence over `[0, time]` into the intervals its cadence
   * is made of.
   *
   * Each cue interpolates its unit from `from` to `to`, so the ground covered
   * inside a cue is its straight-line x-z displacement scaled by the same eased
   * progress `prepareSampleFormationMotion` places the unit by: the two read one law,
   * and a member's feet cannot disagree with where its unit stands. Every
   * easing a formation cue allows is monotone, so an interval never covers
   * negative ground.
   *
   * A gap between cues covers nothing. The state a unit holds between two cues
   * is the earlier cue's exact `to`, and a jump from that state to the next
   * cue's `from` is a discontinuity the sampler already permits rather than
   * travel a member could walk, so it contributes seconds and no distance. The
   * gait is retained across it, because a unit that has stopped is still doing
   * whatever its last cue had it doing.
   *
   * Turning is reported apart from travel because the two reach a member
   * differently: every member of a unit covers the unit's translation, while
   * the ground a turn carries a member over is that member's own distance from
   * the pivot. A consumer that knows a member's radius composes them; one that
   * does not still gets the unit's travel exactly.
   *
   * Cues are ordered by start alone. The builder refuses overlapping or
   * zero-length cues inside one unit, so no two starts tie in valid input; in
   * malformed input the input's own order is kept. A negative `time` yields no
   * segments.
   */
  export function prepareFormationCadenceSegments(
    motions: readonly IAutoMovieFormationMotion[],
    formation: string,
  ): IFormationCadenceReader {
    const cues: ICadenceCue[] = motions
      .filter(
        (cue: IAutoMovieFormationMotion): boolean => cue.formation === formation,
      )
      .sort(
        (
          left: IAutoMovieFormationMotion,
          right: IAutoMovieFormationMotion,
        ): number => left.start - right.start,
      )
      .map((cue: IAutoMovieFormationMotion): ICadenceCue => {
        const ratio = prepareCueRatio(cue);
        return {
          start: cue.start,
          end: cue.end,
          gait: cue.gait ?? cue.action,
          distance: Math.hypot(
            cue.to.translation.x - cue.from.translation.x,
            cue.to.translation.z - cue.from.translation.z,
          ),
          turn: Math.abs(cue.to.facingOffsetDeg - cue.from.facingOffsetDeg) * Math.PI,
          ratio: (t: number): number => t >= cue.end ? 1 : ratio(t),
        };
      });
    function traverse(t: number): IAutoMovieFormationCadenceSegment[] {
      const end: number = Math.max(0, t);
      const segments: IAutoMovieFormationCadenceSegment[] = [];
      let cursor: number = 0;
      let gait: string | null = null;
      function hold(end: number): void {
        if (end <= cursor) return;
        segments.push({ gait, seconds: end - cursor, distance: 0, turn: 0 });
        cursor = end;
      }
      for (const cue of cues) {
        if (cue.start >= end) break;
        hold(cue.start);
        const closed: number = Math.min(cue.end, end);
        const covered: number = cue.ratio(closed) - cue.ratio(cursor);
        segments.push({
          gait: cue.gait,
          seconds: closed - cursor,
          distance: cue.distance * covered,
          turn: (cue.turn * covered) / 180,
        });
        cursor = closed;
        gait = cue.gait;
      }
      hold(end);
      return segments;
    }
    if (cues.some((cue, index) =>
      !Number.isFinite(cue.start) ||
      !Number.isFinite(cue.end) ||
      cue.start < (cues[index - 1]?.end ?? 0) ||
      cue.end <= cue.start,
    )) return Object.assign(traverse, {
      prepareFold: <Value>(
        start: Value,
        add: (value: Value, segment: IAutoMovieFormationCadenceSegment) => Value,
      ) => (t: number): Value => traverse(t).reduce(add, start),
    });

    const prefix: (() => IAutoMovieFormationCadenceSegment)[] = [];
    let cursor = 0;
    let gait: string | null = null;
    const prepared = cues.map((cue) => {
      if (cue.start > cursor) {
        const gap: IAutoMovieFormationCadenceSegment = {
          gait,
          seconds: cue.start - cursor,
          distance: 0,
          turn: 0,
        };
        prefix.push(() => ({ ...gap }));
      }
      const throughGap = prefix.length;
      let sample: (t: number) => IAutoMovieFormationCadenceSegment;
      try {
        const startRatio = cue.ratio(cue.start);
        sample = (t) => {
          const covered = cue.ratio(t) - startRatio;
          return {
            gait: cue.gait,
            seconds: t - cue.start,
            distance: cue.distance * covered,
            turn: (cue.turn * covered) / 180,
          };
        };
        const settled = sample(cue.end);
        prefix.push(() => ({ ...settled }));
      } catch (error) {
        sample = (): never => { throw error; };
        prefix.push(() => sample(cue.end));
      }
      cursor = cue.end;
      gait = cue.gait;
      return { ...cue, throughGap, throughCue: prefix.length, sample };
    });
    const firstIncomplete = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      prepared.length,
      (index) => prepared[index]!.end,
    );
    function select(t: number): {
      complete: number;
      tail: (() => IAutoMovieFormationCadenceSegment) | undefined;
    } {
      const end = Math.max(0, t);
      const index = firstIncomplete(end);
      const next = prepared[index];
      const prior = prepared[index - 1];
      const complete = next !== undefined && next.start < end
        ? next.throughGap
        : (prior?.throughCue ?? 0);
      if (next !== undefined && next.start < end)
        return { complete, tail: () => next.sample(end) };
      if (end > (prior?.end ?? 0))
        return { complete, tail: () => ({
          gait: prior?.gait ?? null,
          seconds: end - (prior?.end ?? 0),
          distance: 0,
          turn: 0,
        }) };
      return { complete, tail: undefined };
    }
    const read = (t: number): IAutoMovieFormationCadenceSegment[] => {
      if (Number.isNaN(t)) return traverse(t);
      const { complete, tail } = select(t);
      const segments = prefix.slice(0, complete).map((read) => read());
      if (tail !== undefined) segments.push(tail());
      return segments;
    };
    return Object.assign(read, {
      prepareFold: <Value>(
        start: Value,
        add: (value: Value, segment: IAutoMovieFormationCadenceSegment) => Value,
      ) => {
        const folded: (() => Value)[] = [() => start];
        for (const read of prefix) {
          try {
            const value = add(folded[folded.length - 1]!(), read());
            folded.push(() => value);
          } catch (error) {
            folded.push((): never => { throw error; });
          }
        }
        return (t: number): Value => {
          if (Number.isNaN(t)) return traverse(t).reduce(add, start);
          const { complete, tail } = select(t);
          const value = folded[complete]!();
          return tail === undefined ? value : add(value, tail());
        };
      },
    });
  }

  /** Cadence segments or a consumer's fold with its completed prefix prepared. */
  export interface IFormationCadenceReader {
    (t: number): IAutoMovieFormationCadenceSegment[];
    /**
     * Fold the segments up to second `t` from `start` with `add`, the completed
     * segments folded once in preparation.
     */
    prepareFold<Value>(
      start: Value,
      add: (value: Value, segment: IAutoMovieFormationCadenceSegment) => Value,
    ): (t: number) => Value;
  }

  /**
   * How far the terrain under one point rises above the terrain under the
   * anchor, in metres.
   *
   * Relief rather than absolute ground, so `anchor.y` keeps meaning what it
   * always meant: the height the unit was staged at. A unit standing on its
   * ground has an anchor on that ground, and every member then lands on the
   * ground under itself; a unit deliberately staged a metre above its terrain
   * keeps that metre all the way up the hill instead of being snapped down at
   * placement time. Level terrain gives zero relief everywhere.
   *
   * Zero when the formation declares no terrain, when the point is over none,
   * and when the anchor itself is over none: relief is measured from the
   * anchor's own ground, and without that datum there is no rise to state. Each
   * is a fact about what was authored rather than a fallback that guesses.
   *
   * The anchor's ground height is looked up at each call, so nothing is kept
   * between calls and a record may change its `anchor` or `ground` between
   * them.
   */
  export function formationGroundRelief(
    formation: IAutoMovieFormationGroundRelief.IFormation,
    point: IAutoMovieGroundQueryPoint,
  ): number {
    const surfaces: readonly IAutoMovieWorldSurface[] | undefined =
      formation.ground;
    if (surfaces === undefined || surfaces.length === 0) return 0;
    const height = prepareReadGroundHeight(surfaces);
    const here: number | null = height(point);
    if (here === null) return 0;
    const datum: number | null = height(formation.anchor);
    return datum === null ? 0 : here - datum;
  }

  /**
   * Regenerate one exact formation slot from its design, in constant memory.
   *
   * Measurement scripts call this on loaded design records. The compiled path,
   * `compiledFormationSlot` behind the source oracle, hands the same
   * {@link formationSlotRecord} identity law and {@link formationSlotPosition}
   * placement a compiled formation, so a slot asked of a design grounded on the
   * compiled terrain snapshot equals the slot the viewer draws. Without
   * `ground`, the member stands at the anchor's height. No filesystem or
   * project state is consulted. Throws a `RangeError` for a slot outside `[0,
   * count)`.
   */
  export function formationSlot(
    formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding,
    slot: number,
  ): IAutoMovieFormationSlot {
    return formationSlotRecord(formation, slot, {
      actor:
        formation.heroOverrides.find(
          (hero: IAutoMovieFormationDesign["heroOverrides"][number]): boolean =>
            hero.slot === slot,
        )?.actor ?? null,
      position: formationSlotPosition(formation, slot),
    });
  }

  /**
   * Where one slot of a formation stands at rest, in world space.
   *
   * The position half of `formationSlot`, taken on its own because a consumer
   * that only asks where a member is should not have to hold the hero overrides
   * and model group that name it. The compiled formation carries exactly this
   * much, so the builder, the overlap and ground gates, the geometry
   * measurement and the viewer all place a member through this one function,
   * and a gate and a renderer cannot disagree about where a unit is standing.
   *
   * The slot is laid out in the unit's own frame by its layout and dressing,
   * rotated by `facingDeg` about the anchor, and raised by
   * {@link formationGroundRelief}: the ground under the member, not the ground
   * under the group. With a `reform`, the previous completed layout's point (or
   * the designed point when fromLayout is absent) and target local point are
   * blended by its progress before heading and terrain apply, and the target
   * point takes the target layout's own dressing, so a finished re-form stands
   * exactly where a unit designed in the target layout would.
   *
   * A design laid in blocks (`blocks`) places a slot by its block's layout,
   * turned by the block's facing and moved by its offset in the unit's frame,
   * before the same heading and relief; a re-form reads the one layout and is
   * not applied to blocks.
   *
   * The slot must be a safe integer in `[0, formation.count)`. An invalid index
   * throws a `RangeError` before layout or terrain is read.
   */
  export function formationSlotPosition(
    formation: IAutoMovieFormationPlacement,
    slot: number,
    reform: IAutoMovieFormationReform | null = null,
  ): IAutoMovieVector3 {
    assertFormationSlot(formation, slot);
    const world = prepareWorldFormationPoint(formation, (point) =>
      formationGroundRelief(formation, point),
    );
    return prepareFormationPlacement(formation, world)(slot, reform);
  }

  /** Prepare fixed terrain and heading for all of a formation's slots. */
  export function prepareFormationSlotPosition(
    formation: IAutoMovieFormationPlacement,
  ): (slot: number, reform?: IAutoMovieFormationReform | null) => IAutoMovieVector3 {
    return prepareFormationPlacement(
      formation,
      prepareGroundedFormationPoint(formation),
    );
  }

  /**
   * The member record one formation slot regenerates to.
   *
   * A design and a compiled formation share this identity law and differ only
   * in what they hand it: where a promoted hero is spelled, and the terrain the
   * slot's position is placed on. A hero slot is named by its actor and an
   * anonymous slot by `formation:<id>:slot:<six-digit slot>`; every member
   * carries the base model and the designed heading; and its motion phase in
   * `[0, 1)` is seeded by the formation seed and the slot under the phase
   * domain constant, whichever actor or position it is handed. The slot index
   * is not range-checked here; the caller's placement already refused it.
   */
  export function formationSlotRecord(
    formation: IAutoMovieFormationSlotRecord.IFormation,
    slot: number,
    member: IAutoMovieFormationSlotRecord.IMember,
  ): IAutoMovieFormationSlot {
    return {
      slot,
      node:
        member.actor ??
        `formation:${formation.id}:slot:${String(slot).padStart(6, "0")}`,
      actor: member.actor,
      model: formation.model,
      position: member.position,
      facingDeg: formation.facingDeg,
      motionPhase: AutoMovieEngineMath.seededValue(
        formation.seed,
        slot,
        0x70686173,
      ),
    };
  }

  /**
   * Compose a unit's cue and one member's own cue into that member's placement.
   *
   * One owner for the whole composition, because four consumers ask this
   * question and a private copy in any of them is how a review frame comes to
   * disagree with the gate that passed it. The unit's cue places the member
   * exactly as it always did; the member's own cue then displaces and turns it
   * inside the unit.
   */
  export function preparePlaceFormationSlot(
    anchor: IAutoMovieVector3,
    baseFacingDeg: number,
  ): (
    unit: IAutoMovieFormationMotionState,
  ) => (
    props: Omit<IAutoMoviePlaceFormationSlot.IProps, "anchor" | "baseFacingDeg" | "unit">,
  ) => IAutoMovieFormationSlotPlacement {
    const place = prepareFormationFrame(anchor, baseFacingDeg);
    return (unit) => {
      const frame = place.at(unit);
      return (props): IAutoMovieFormationSlotPlacement => {
        const placed = frame.point(place.local(props.position));
        const offset = frame.offset(props.member.offset);
        return {
          present: props.member.present,
          position: {
            x: placed.x + offset.x,
            y: placed.y + offset.y,
            z: placed.z + offset.z,
          },
          facingDeg:
            props.facingDeg + unit.facingOffsetDeg + props.member.facingOffsetDeg,
        };
      };
    };
  }

  /**
   * Turn a unit-local displacement into the frame a unit's members are placed
   * in.
   *
   * A member's offset is authored in its unit's own frame: `+x` is the unit's
   * left-to-right and `+z` its front-to-back, whichever way the unit happens to
   * be pointing. {@link prepareTransformFormationPoint} rotates a unit's interior by
   * the same total heading, so an offset joins a placed point only after this
   * turns it, and a member that stepped aside keeps stepping aside once its
   * unit turns.
   *
   * Taken as a heading in degrees rather than as a unit, because the two
   * consumers of this arithmetic hold different halves of it: a gate composing
   * a whole world placement passes the unit's designed heading plus the offset
   * its cue has turned it by, while a renderer whose scene graph already
   * carries the cue's rotation passes only the designed heading. Finite heading
   * and offset arithmetic are caller premises; a heading whose degree-to-radian
   * product overflows propagates nonfinite coordinates.
   */
  export function prepareRotateFormationLocalOffset(
    headingDeg: number,
  ): (offset: IAutoMovieVector3) => IAutoMovieVector3 {
    const radians: number = (headingDeg * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    return (offset: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: offset.x * cosine + offset.z * sine,
      y: offset.y,
      z: -offset.x * sine + offset.z * cosine,
    });
  }

  /** Bound all eight transformed corners of a formation's axis-aligned box. */
  export function prepareTransformFormationBounds(
    bounds: IAutoMovieFormationBounds,
    anchor: IAutoMovieVector3,
    baseFacingDeg: number = 0,
  ): (motion: IAutoMovieFormationMotionState) => IAutoMovieFormationBounds {
    const place = prepareFormationFrame(anchor, baseFacingDeg);
    const corners: IAutoMovieVector3[] = [bounds.min.x, bounds.max.x].flatMap(
      (x) =>
        [bounds.min.y, bounds.max.y].flatMap((y) =>
          [bounds.min.z, bounds.max.z].map((z) => place.local({ x, y, z })),
        ),
    );
    return (motion): IAutoMovieFormationBounds => {
      const moved = corners.map(place.at(motion).point);
      return {
        min: {
          x: Math.min(...moved.map((point) => point.x)),
          y: Math.min(...moved.map((point) => point.y)),
          z: Math.min(...moved.map((point) => point.z)),
        },
        max: {
          x: Math.max(...moved.map((point) => point.x)),
          y: Math.max(...moved.map((point) => point.y)),
          z: Math.max(...moved.map((point) => point.z)),
        },
      };
    };
  }

  /** Apply one sampled formation state to a designed world-space point. */
  export function prepareTransformFormationPoint(
    point: IAutoMovieVector3,
    anchor: IAutoMovieVector3,
    baseFacingDeg: number = 0,
  ): (motion: IAutoMovieFormationMotionState) => IAutoMovieVector3 {
    const read = prepareFormationFrame(anchor, baseFacingDeg);
    const local = read.local(point);
    return (motion): IAutoMovieVector3 => read.at(motion).point(local);
  }

  /** Prepare a shared formation frame for a group of points at one moment. */
  export function prepareTransformFormationPoints(
    anchor: IAutoMovieVector3,
    baseFacingDeg: number,
  ): (motion: IAutoMovieFormationMotionState) =>
    (point: IAutoMovieVector3) => IAutoMovieVector3 {
    const frame = prepareFormationFrame(anchor, baseFacingDeg);
    return (motion) => {
      const { point } = frame.at(motion);
      return (world) => point(frame.local(world));
    };
  }

  /**
   * Sample one formation's authored cue sequence at finite absolute seconds.
   * Matching cues sort by start and code-unit id; the first active cue wins.
   * Identity precedes the first cue, completed targets remain between cues and
   * reform progress survives cues without a new layout. A new layout starts at
   * the previous completed arrangement; the first starts at the design.
   * Retained translation, spacing and layout records alias authored inputs and
   * must be treated read-only.
   */
  export function prepareSampleFormationMotion(
    motions: readonly IAutoMovieFormationMotion[],
    formation: string,
  ): IFormationMotionReader {
    const cues = motions
      .filter((cue): boolean => cue.formation === formation)
      .sort((left, right): number =>
        left.start - right.start ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
      );
    const identity: IAutoMovieSampledFormationMotion = {
      translation: { x: 0, y: 0, z: 0 },
      facingOffsetDeg: 0,
      spacingScale: { lateral: 1, depth: 1 },
      reform: null,
    };
    const initial: IAutoMovieSampledFormationMotion = cues.length === 0
      ? identity
      : { ...cues[0]!.from, reform: null };
    let retained: IFormationMotionSample = {
      motion: initial,
      arrangement: null,
    };
    const layouts: Pick<IAutoMovieFormationReform, "fromLayout" | "layout">[] = [];
    const segments = cues.map((cue) => {
      const ratio = prepareCueRatio(cue);
      const translation = prepareVectorBlend(cue.from.translation, cue.to.translation);
      const facing = AutoMovieEngineEnvelope.prepareLerp(cue.from.facingOffsetDeg, cue.to.facingOffsetDeg);
      const lateral = AutoMovieEngineEnvelope.prepareLerp(cue.from.spacingScale.lateral, cue.to.spacingScale.lateral);
      const depth = AutoMovieEngineEnvelope.prepareLerp(cue.from.spacingScale.depth, cue.to.spacingScale.depth);
      const previous: IAutoMovieFormationReform | null = retained.motion.reform;
      const reform = cue.layout === undefined
        ? previous
        : {
            ...(previous === null ? {} : { fromLayout: previous.layout }),
            layout: cue.layout,
            progress: 1,
          };
      const fixedArrangement: IFormationArrangementSample | null = cue.layout === undefined
        ? retained.arrangement
        : {
            index: layouts.push({
              ...(previous === null ? {} : { fromLayout: previous.layout }),
              layout: cue.layout,
            }) - 1,
            progress: 1,
          };
      retained = { motion: { ...cue.to, reform }, arrangement: fixedArrangement };
      return {
        start: cue.start,
        end: cue.end,
        retained,
        read: (t: number): IFormationMotionSample => {
          const progress = ratio(t);
          return {
            motion: {
              translation: translation(progress),
              facingOffsetDeg: facing(progress),
              spacingScale: { lateral: lateral(progress), depth: depth(progress) },
              reform: cue.layout === undefined ? reform : { ...reform!, progress },
            },
            arrangement: cue.layout === undefined
              ? fixedArrangement
              : { index: fixedArrangement!.index, progress },
          };
        },
      };
    });
    const sample = prepareHeldSegments<IFormationMotionSample>(
      segments,
      { motion: identity, arrangement: null },
      { motion: initial, arrangement: null },
    );
    return Object.assign(
      (t: number): IAutoMovieSampledFormationMotion => sample(t).motion,
      {
        sample,
        prepareSlots: (design: IAutoMovieFormationPlacement): IFormationSlots =>
          prepareReformSlots(design, layouts),
      },
    );
  }

  /** The sampled unit motion and its already selected arrangement. */
  export interface IFormationMotionSample {
    /** The unit's sampled motion. */
    motion: IAutoMovieSampledFormationMotion;

    /** The layout pair and progress, or null before the first new layout. */
    arrangement: IFormationArrangementSample | null;
  }

  /** The layout pair selected by the unit's motion and its blend progress. */
  export interface IFormationArrangementSample {
    /** The layout pair's index, in the order the cues introduce layouts. */
    index: number;

    /** The blend from the pair's first layout, 0, to its second, 1. */
    progress: number;
  }

  /** A unit's motion, with a common stage for its member placements. */
  export interface IFormationMotionReader {
    (t: number): IAutoMovieSampledFormationMotion;
    /** The motion and its selected arrangement at second `t`. */
    sample: (t: number) => IFormationMotionSample;
    /** Prepare the members' slot readers for a designed placement. */
    prepareSlots: (design: IAutoMovieFormationPlacement) => IFormationSlots;
  }

  /** The unit's designed placement and its member-specific reform readers. */
  export interface IFormationSlots {
    /** A slot's resting position, under a reform when supplied. */
    rest: (slot: number, reform?: IAutoMovieFormationReform | null) => IAutoMovieVector3;
    /**
     * Prepare one member's reader of its position at an arrangement sample;
     * a null sample reads `rest`.
     */
    prepareMember: (
      slot: number,
      rest: IAutoMovieVector3,
    ) => (sample: IFormationArrangementSample | null) => IAutoMovieVector3;
  }

  /**
   * Sample what one named member of a unit is doing differently at one time.
   *
   * The unit-level sampler answers for the whole crowd at once; this answers
   * for one member of it. The retention law is deliberately the same one:
   * identity before the first cue that names this slot, interpolation inside a
   * cue, and the cue's exact `to` state retained after it ends. That is what
   * lets a member removed once stay removed, and a member that fell stay down,
   * without the author restating either every second of the shot.
   *
   * `present` is not interpolated, because half-drawn is not a state a member
   * can be in. Inside a cue the member holds `from.present`; from the cue's end
   * it holds `to.present`, which the retention above already carries. So a cue
   * whose `from` is present and whose `to` is not takes its member out of the
   * shot at the cue's end, and one absent at both ends takes it out at the
   * cue's start.
   *
   * Selection scans all supplied cues and their slot lists before sorting
   * matches by start and code-unit id. Identity and retained states alias
   * module/input records; consumers must treat returned states as read-only.
   */
  export function prepareSampleFormationSlotMotion(
    motions: readonly IAutoMovieFormationSlotMotion[],
    formation: string,
    slot: number,
  ): (t: number) => IAutoMovieFormationSlotState {
    const cues = motions
      .filter((cue): boolean => cue.formation === formation && cue.slots.includes(slot))
      .sort(compareFormationSlotCues);
    return prepareHeldSegments(
      cues.map(prepareFormationSlotSegment),
      IAutoMovieEngineIdentityFormationSlotState,
      cues[0]?.from ?? IAutoMovieEngineIdentityFormationSlotState,
    );
  }

  /**
   * Prepare member motion for the slots one consumer will read.
   *
   * Cues stay fixed for this preparation. A slot shares a cue's interpolation
   * with other selected slots and keeps its own ordered holds. The returned
   * readers take shot-local seconds and borrow retained states just as
   * {@link prepareSampleFormationSlotMotion} does. Unselected slots read the
   * identity state.
   */
  export function prepareSampleFormationSlotMotions(
    motions: readonly IAutoMovieFormationSlotMotion[],
    formation: string,
    slots: readonly number[],
  ): (slot: number) => (t: number) => IAutoMovieFormationSlotState {
    const identity = (): IAutoMovieFormationSlotState =>
      IAutoMovieEngineIdentityFormationSlotState;
    if (slots.length === 0 || motions.length === 0) return () => identity;

    const selected: Set<number> = new Set(slots);
    const bySlot: Map<number, IAutoMovieFormationSlotMotion[]> = new Map();
    for (const cue of motions) {
      if (cue.formation !== formation) continue;
      for (const slot of new Set(cue.slots)) {
        if (!selected.has(slot)) continue;
        const cues = bySlot.get(slot);
        if (cues === undefined) bySlot.set(slot, [cue]);
        else cues.push(cue);
      }
    }

    const segments = new Map<
      IAutoMovieFormationSlotMotion,
      IHeldSegment<IAutoMovieFormationSlotState>
    >();
    function segmentOf(
      cue: IAutoMovieFormationSlotMotion,
    ): IHeldSegment<IAutoMovieFormationSlotState> {
      const prepared = segments.get(cue);
      if (prepared !== undefined) return prepared;
      const segment = prepareFormationSlotSegment(cue);
      segments.set(cue, segment);
      return segment;
    }

    const readers = new Map<number, (t: number) => IAutoMovieFormationSlotState>();
    for (const slot of selected) {
      const cues = bySlot.get(slot);
      if (cues === undefined) continue;
      cues.sort(compareFormationSlotCues);
      readers.set(
        slot,
        prepareHeldSegments(
          cues.map(segmentOf),
          IAutoMovieEngineIdentityFormationSlotState,
          cues[0]!.from,
        ),
      );
    }
    return (slot) => readers.get(slot) ?? identity;
  }

  /**
   * Select automatic formation LOD from distance and projected contribution.
   *
   * Twenty-four projected pixels are neutral. A prior tier retains a 10%
   * boundary deadband so camera jitter cannot thrash instance buffers. The
   * caller supplies an ordered admitted tier list, distance/pixel values and an
   * optional fractional hysteresis. Returned lod aliases that list.
   */
  export function selectFormationLod(
    input: IAutoMovieFormationLodInput,
  ): IAutoMovieFormationLodSelection {
    if (input.lod.length === 0)
      throw new Error("A compiled formation requires at least one LOD tier.");
    const projectedPixels: number = Math.max(1, input.projectedPixels);
    const effectiveDistance: number = input.distance * (24 / projectedPixels);
    const matchedIndex: number = input.lod.findIndex(
      (lod: IAutoMovieCompiledFormationLod): boolean =>
        lod.maxDistance === null || effectiveDistance <= lod.maxDistance,
    );
    const desiredIndex: number =
      matchedIndex < 0 ? input.lod.length - 1 : matchedIndex;
    const previousIndex: number = input.lod.findIndex(
      (lod: IAutoMovieCompiledFormationLod): boolean =>
        lod.tier === input.previous,
    );
    if (previousIndex < 0 || previousIndex === desiredIndex)
      return { lod: input.lod[desiredIndex]!, effectiveDistance };
    const hysteresis: number = input.hysteresis ?? 0.1;
    if (desiredIndex > previousIndex) {
      const boundary: number = input.lod[previousIndex]!.maxDistance!;
      if (effectiveDistance <= boundary * (1 + hysteresis))
        return { lod: input.lod[previousIndex]!, effectiveDistance };
    } else {
      const boundary: number = input.lod[desiredIndex]!.maxDistance!;
      if (effectiveDistance >= boundary * (1 - hysteresis))
        return { lod: input.lod[previousIndex]!, effectiveDistance };
    }
    return { lod: input.lod[desiredIndex]!, effectiveDistance };
  }

  function prepareGroundedFormationPoint(
    formation: IAutoMovieFormationPlacement,
  ): (point: ILocalPoint) => IAutoMovieVector3 {
    const ground = formation.ground;
    const height = ground === undefined || ground.length === 0
      ? undefined
      : prepareReadGroundHeight(ground);
    const datum = height?.(formation.anchor) ?? null;
    return prepareWorldFormationPoint(formation, (point): number => {
      if (datum === null) return 0;
      const here = height!(point);
      return here === null ? 0 : here - datum;
    });
  }

  function prepareWorldFormationPoint(
    formation: IAutoMovieFormationPlacement,
    relief: (point: IAutoMovieGroundQueryPoint) => number,
  ): (point: ILocalPoint) => IAutoMovieVector3 {
    const radians: number = (formation.facingDeg * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    return (point) => {
      const x: number = formation.anchor.x + point.x * cosine + point.z * sine;
      const z: number = formation.anchor.z - point.x * sine + point.z * cosine;
      return { x, y: formation.anchor.y + relief({ x, z }), z };
    };
  }

  function prepareFormationPlacement(
    formation: IAutoMovieFormationPlacement,
    world: (point: ILocalPoint) => IAutoMovieVector3,
  ): (slot: number, reform?: IAutoMovieFormationReform | null) => IAutoMovieVector3 {
    const block = formation.blocks !== undefined && formation.blocks.length !== 0
      ? prepareBlockPoint(formation, formation.blocks)
      : undefined;
    return (slot, reform = null): IAutoMovieVector3 => {
      assertFormationSlot(formation, slot);
      // Blocks place the slot in the design's frame before heading and terrain.
      const blocked = block?.(slot) ?? null;
      const origin: ILocalPoint = blocked ?? localFormationPoint(
        formation,
        slot,
        reform?.fromLayout ?? formation.layout,
      );
      const point = reform === null || blocked !== null
        ? origin
        : blendLocalPoints(
            origin,
            localFormationPoint(formation, slot, reform.layout),
            reform.progress,
          );
      return world(point);
    };
  }

  function prepareReformSlots(
    formation: IAutoMovieFormationPlacement,
    reforms: readonly Pick<IAutoMovieFormationReform, "fromLayout" | "layout">[],
  ): IFormationSlots {
    const world = prepareGroundedFormationPoint(formation);
    const rest = prepareFormationPlacement(formation, world);
    if (reforms.length === 0 || (formation.blocks?.length ?? 0) > 0)
      return { rest, prepareMember: (_slot, point) => () => point };

    const layouts: IAutoMovieFormationLayout[] = [];
    function index(layout: IAutoMovieFormationLayout): number {
      const at = layouts.indexOf(layout);
      return at === -1 ? layouts.push(layout) - 1 : at;
    }
    const pairs = reforms.map(({ fromLayout, layout }) => ({
      from: index(fromLayout ?? formation.layout),
      to: index(layout),
    }));
    const dressed = layouts.flatMap((layout) =>
      layout.kind === "scatter" || layout.dressing === undefined
        ? []
        : [layout.dressing],
    );
    const lateral = dressed.some((item) => item.lateral !== 0);
    const depth = dressed.some((item) => item.depth !== 0);

    return {
      rest,
      prepareMember: (slot, resting) => {
        const dressing: IDressedFormationPointDressing = {
          lateral: lateral
            ? AutoMovieEngineMath.seededValue(formation.seed, slot, 0x64726573) * 2 - 1
            : 0,
          depth: depth
            ? AutoMovieEngineMath.seededValue(formation.seed, slot, 0x73646570) * 2 - 1
            : 0,
        };
        const points = layouts.map((layout) =>
          localFormationPoint(formation, slot, layout, dressing),
        );
        const readers = pairs.map(({ from, to }) => {
          const a = points[from]!;
          const b = points[to]!;
          const x = AutoMovieEngineEnvelope.prepareLerp(a.x, b.x);
          const z = AutoMovieEngineEnvelope.prepareLerp(a.z, b.z);
          const starting = world({ x: x(0), z: z(0) });
          const settled = world({ x: x(1), z: z(1) });
          return (progress: number): IAutoMovieVector3 =>
            progress === 0
              ? starting
              : progress === 1
                ? settled
                : world({ x: x(progress), z: z(progress) });
        });
        return (sample) =>
          sample === null ? resting : readers[sample.index]!(sample.progress);
      },
    };
  }

  function assertFormationSlot(formation: IAutoMovieFormationPlacement, slot: number): void {
    if (slot < 0 || slot >= formation.count)
      throw new RangeError(
        `Formation "${formation.id}" slot ${slot} is outside 0..${formation.count - 1}.`,
      );
  }

  interface IFormationFrame {
    point: (point: IAutoMovieVector3) => IAutoMovieVector3;
    offset: (offset: IAutoMovieVector3) => IAutoMovieVector3;
  }

  function prepareFormationFrame(
    anchor: IAutoMovieVector3,
    baseFacingDeg: number,
  ): {
    local: (point: IAutoMovieVector3) => IAutoMovieVector3;
    at: (motion: IAutoMovieFormationMotionState) => IFormationFrame;
  } {
    const baseRadians: number = (baseFacingDeg * Math.PI) / 180;
    const baseCosine: number = Math.cos(baseRadians);
    const baseSine: number = Math.sin(baseRadians);
    const local = (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const deltaX: number = point.x - anchor.x;
      const deltaZ: number = point.z - anchor.z;
      return {
        x: deltaX * baseCosine - deltaZ * baseSine,
        y: point.y,
        z: deltaX * baseSine + deltaZ * baseCosine,
      };
    };
    const at = (motion: IAutoMovieFormationMotionState): IFormationFrame => {
      const radians: number =
        ((baseFacingDeg + motion.facingOffsetDeg) * Math.PI) / 180;
      const cosine: number = Math.cos(radians);
      const sine: number = Math.sin(radians);
      return {
        point: (point): IAutoMovieVector3 => {
          const localX: number = point.x * motion.spacingScale.lateral;
          const localZ: number = point.z * motion.spacingScale.depth;
          return {
            x: anchor.x + motion.translation.x + localX * cosine + localZ * sine,
            y: point.y + motion.translation.y,
            z: anchor.z + motion.translation.z - localX * sine + localZ * cosine,
          };
        },
        offset: (offset): IAutoMovieVector3 => ({
          x: offset.x * cosine + offset.z * sine,
          y: offset.y,
          z: -offset.x * sine + offset.z * cosine,
        }),
      };
    };
    return { local, at };
  }

  function compareFormationSlotCues(
    left: IAutoMovieFormationSlotMotion,
    right: IAutoMovieFormationSlotMotion,
  ): number {
    return left.start - right.start ||
      AutoMovieEngineText.compareCodeUnits(left.id, right.id);
  }

  function prepareFormationSlotSegment(
    cue: IAutoMovieFormationSlotMotion,
  ): IHeldSegment<IAutoMovieFormationSlotState> {
    const ratio = prepareCueRatio(cue);
    const offset = prepareVectorBlend(cue.from.offset, cue.to.offset);
    const facing = AutoMovieEngineEnvelope.prepareLerp(
      cue.from.facingOffsetDeg,
      cue.to.facingOffsetDeg,
    );
    return {
      start: cue.start,
      end: cue.end,
      retained: cue.to,
      read: (t: number): IAutoMovieFormationSlotState => {
        const progress = ratio(t);
        return {
          present: cue.from.present,
          offset: offset(progress),
          facingOffsetDeg: facing(progress),
        };
      },
    };
  }

  interface IHeldSegment<State> {
    start: number;
    end: number;
    retained: State;
    read: (t: number) => State;
  }

  function prepareHeldSegments<State>(
    segments: readonly IHeldSegment<State>[],
    identity: State,
    initial: State,
  ): (t: number) => State {
    // A cue can pass only after every preceding cue has passed. The prefix
    // completion times preserve that priority even for overlapping cues.
    let end = -Infinity;
    const times = segments.map((segment): number => {
      end = Math.max(
        end,
        Number.isNaN(segment.start) ? -Infinity : segment.start,
        Number.isNaN(segment.end) ? -Infinity : segment.end,
      );
      return end;
    });
    const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length,
      (index) => times[index]!,
    );
    return (t): State => {
      if (segments.length === 0 || t < segments[0]!.start) return identity;
      const index = Number.isNaN(t) ? segments.length : after(t);
      const segment = segments[index];
      if (segment !== undefined && !(t < segment.start)) return segment.read(t);
      return index === 0 ? initial : segments[index - 1]!.retained;
    };
  }

  function prepareVectorBlend(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): (u: number) => IAutoMovieVector3 {
    const x = AutoMovieEngineEnvelope.prepareLerp(from.x, to.x);
    const y = AutoMovieEngineEnvelope.prepareLerp(from.y, to.y);
    const z = AutoMovieEngineEnvelope.prepareLerp(from.z, to.z);
    return (u: number): IAutoMovieVector3 => ({ x: x(u), y: y(u), z: z(u) });
  }

  function prepareCueRatio(
    cue: Pick<IAutoMovieFormationMotion, "start" | "end" | "easing">,
  ): (t: number) => number {
    const { start, end } = cue;
    const duration = end - start;
    try {
      const ease = AutoMovieEngineMotionSampling.prepareEase(cue.easing);
      return (t: number): number =>
        ease(Math.max(0, Math.min(1, (t - start) / duration)));
    } catch (error) {
      // A malformed cue used to fail only when a reader entered it.
      return (): never => {
        throw error;
      };
    }
  }

  interface ICadenceCue {
    start: number;
    end: number;
    gait: string;
    distance: number;
    turn: number;
    ratio: (t: number) => number;
  }

  interface ICompileFormationStageMarksSlotsEntry {
    rest: IAutoMovieVector3;
    target: IAutoMovieFormationSlotState;
  }

  /*
   * A slot's point in a design laid in blocks: its block's own point by the
   * block's layout (and the block's seed, the design's when absent), turned by
   * the block's facing as the design's facing turns a point, and moved by its
   * offset. A slot beyond the blocks' counts takes the last block's place in
   * order, which the slot range check above already rules out.
   */
  function prepareBlockPoint(
    formation: IAutoMovieFormationPlacement,
    blocks: NonNullable<IAutoMovieFormationPlacement["blocks"]>,
  ): (slot: number) => ILocalPoint {
    const rows = blocks.map((block) => {
      const local = {
        ...formation,
        count: block.count,
        seed: block.seed ?? formation.seed,
      };
      const radians = ((block.facing ?? 0) * Math.PI) / 180;
      const cosine = Math.cos(radians);
      const sine = Math.sin(radians);
      const lateral = block.offset?.lateral ?? 0;
      const depth = block.offset?.depth ?? 0;
      const layout = block.layout;
      return {
        count: block.count,
        read: (within: number): ILocalPoint => {
          const own = localFormationPoint(local, within, layout);
          return {
            x: lateral + own.x * cosine + own.z * sine,
            z: depth - own.x * sine + own.z * cosine,
          };
        },
      };
    });
    return (slot) => {
      let within = slot;
      let at = 0;
      while (at + 1 < rows.length && within >= rows[at]!.count) {
        within -= rows[at]!.count;
        ++at;
      }
      return rows[at]!.read(within);
    };
  }

  /*
   * A slot's point in the unit's own frame: `x` lateral, `z` depth, in metres.
   */
  interface ILocalPoint {
    x: number;
    z: number;
  }

  function blendLocalPoints(
    from: ILocalPoint,
    to: ILocalPoint,
    progress: number,
  ): ILocalPoint {
    return {
      x: from.x * (1 - progress) + to.x * progress,
      z: from.z * (1 - progress) + to.z * progress,
    };
  }

  /*
   * Offset one slot by its layout's dressing tolerance, deterministically.
   *
   * Formed layouts place members on exact geometry, which reads as one figure
   * repeated on a grid rather than as troops holding a line. `dressing` states
   * how far a member may stand off its slot, and the deviation is drawn from the
   * formation seed and the slot index, the same machinery `scatter` placement and
   * `motionPhase` already use. Nothing is stored per member: the same design
   * regenerates the same crowd on every machine and every run. A layout without
   * `dressing`, or with both tolerances at zero, returns the exact point.
   */
  function dressedFormationPoint(
    formation: IAutoMovieFormationPlacement,
    slot: number,
    layout: Exclude<IAutoMovieFormationLayout, { kind: "scatter" }>,
    point: ILocalPoint,
    ratios?: IDressedFormationPointDressing,
  ): ILocalPoint {
    const dressing: IDressedFormationPointDressing | undefined = layout.dressing;
    if (dressing === undefined) return point;
    function deviation(salt: number, bound: number, ratio: number | undefined): number {
      return bound === 0
        ? 0
        : (ratio ?? (AutoMovieEngineMath.seededValue(formation.seed, slot, salt) * 2 - 1)) *
            bound;
    }
    return {
      x: point.x + deviation(0x64726573, dressing.lateral, ratios?.lateral),
      z: point.z + deviation(0x73646570, dressing.depth, ratios?.depth),
    };
  }

  /*
   * One slot's point in the unit's own frame under the given layout.
   */
  function localFormationPoint(
    formation: IAutoMovieFormationPlacement,
    slot: number,
    layout: IAutoMovieFormationLayout,
    ratios?: IDressedFormationPointDressing,
  ): ILocalPoint {
    if (layout.kind === "line" || layout.kind === "column") {
      const rank: number =
        layout.kind === "line"
          ? Math.floor(slot / layout.files)
          : slot % layout.ranks;
      const file: number =
        layout.kind === "line"
          ? slot % layout.files
          : Math.floor(slot / layout.ranks);
      return dressedFormationPoint(
        formation,
        slot,
        layout,
        {
          x: (file - (layout.files - 1) / 2) * layout.spacing.lateral,
          z: rank * layout.spacing.depth,
        },
        ratios,
      );
    }
    if (layout.kind === "wedge") {
      const row: number = Math.floor(Math.sqrt(slot));
      const column: number = slot - row * row - row;
      return dressedFormationPoint(
        formation,
        slot,
        layout,
        {
          x: column * layout.spacing.lateral,
          z: row * layout.spacing.depth,
        },
        ratios,
      );
    }
    if (layout.kind === "arc") {
      const ratio: number =
        formation.count === 1 ? 0.5 : slot / (formation.count - 1);
      const radians: number = ((ratio - 0.5) * layout.arcDegrees * Math.PI) / 180;
      return dressedFormationPoint(
        formation,
        slot,
        layout,
        {
          x: Math.sin(radians) * layout.radius,
          z: Math.cos(radians) * layout.radius,
        },
        ratios,
      );
    }
    const radius: number =
      Math.sqrt(
        AutoMovieEngineMath.seededValue(formation.seed, layout.seed, slot, 0),
      ) * layout.radius;
    const angle: number =
      AutoMovieEngineMath.seededValue(formation.seed, layout.seed, slot, 1) *
      Math.PI *
      2;
    return {
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
    };
  }

  interface IDressedFormationPointDressing {
    lateral: number;
    depth: number;
  }
}
