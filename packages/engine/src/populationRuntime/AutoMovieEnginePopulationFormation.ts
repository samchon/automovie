import type {
  IAutoMovieFormationBounds,
  IAutoMovieFormationCadenceSegment,
  IAutoMovieFormationGroundRelief,
  IAutoMovieFormationGrounding,
  IAutoMovieFormationLodInput,
  IAutoMovieFormationLodSelection,
  IAutoMovieFormationMotionState,
  IAutoMovieFormationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieFormationSlot,
  IAutoMovieFormationSlotPlacement,
  IAutoMovieFormationSlotRecord,
  IAutoMovieFormationStageMarkSet,
  IAutoMovieGroundQueryPoint,
  IAutoMoviePlaceFormationSlot,
  IAutoMovieSampledFormationMotion,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  IAutoMovieFormationDesign,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
  IAutoMovieFormationLayout,
  IAutoMovieCompiledFormationLod,
} from "@automovie/interface";

import { IAutoMovieEngineIdentityFormationSlotState } from "../constants/IAutoMovieEngineIdentityFormationSlotState";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineEnvelope } from "../motion/AutoMovieEngineEnvelope";
import { readGroundHeight } from "../space/world/internal/readGroundHeight";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";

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
          previous?.rest ?? formationSlotPosition(local, mark.slot);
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
   * formation state by {@link transformFormationPoint}, plus `source.translation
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
  export function composeFormationHeroTransform(
    base: IAutoMovieTransform,
    source: IAutoMovieTransform,
    anchor: IAutoMovieVector3,
    motion: IAutoMovieFormationMotionState,
    baseFacingDeg: number = 0,
  ): IAutoMovieTransform {
    return {
      translation: AutoMovieEngineVector3.add(
        transformFormationPoint(base.translation, anchor, motion, baseFacingDeg),
        AutoMovieEngineVector3.subtract(source.translation, base.translation),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.fromAxisAngle(UP, baseFacingDeg + motion.facingOffsetDeg),
        AutoMovieEngineQuaternion.multiply(AutoMovieEngineQuaternion.inverse(base.rotation), source.rotation),
      ),
      scale: { ...source.scale },
    };
  }

  /**
   * Cut one unit's cue sequence over `[0, time]` into the intervals its cadence
   * is made of.
   *
   * Each cue interpolates its unit from `from` to `to`, so the ground covered
   * inside a cue is its straight-line x-z displacement scaled by the same eased
   * progress `sampleFormationMotion` places the unit by: the two read one law,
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
  export function formationCadenceSegments(
    motions: readonly IAutoMovieFormationMotion[],
    formation: string,
    time: number,
  ): IAutoMovieFormationCadenceSegment[] {
    const cues: IAutoMovieFormationMotion[] = motions
      .filter(
        (cue: IAutoMovieFormationMotion): boolean => cue.formation === formation,
      )
      .sort(
        (
          left: IAutoMovieFormationMotion,
          right: IAutoMovieFormationMotion,
        ): number => left.start - right.start,
      );
    const end: number = Math.max(0, time);
    const segments: IAutoMovieFormationCadenceSegment[] = [];
    let cursor: number = 0;
    let gait: string | null = null;
    function hold(until: number): void {
      if (until <= cursor) return;
      segments.push({ gait, seconds: until - cursor, distance: 0, turn: 0 });
      cursor = until;
    }
    for (const cue of cues) {
      if (cue.start >= end) break;
      hold(cue.start);
      const closed: number = Math.min(cue.end, end);
      // `at >= cue.end` is the sampler's own rule that a finished cue sits at its
      // exact `to` state, which is what carries a `step` cue's whole displacement
      // at its end instead of losing it to a curve that never reaches one.
      function progress(at: number): number {
        return at >= cue.end
          ? 1
          : AutoMovieEngineMotionSampling.ease(
              cue.easing,
              Math.max(0, Math.min(1, (at - cue.start) / (cue.end - cue.start))),
            );
      }
      const covered: number = progress(closed) - progress(cursor);
      const cueGait: string = cue.gait ?? cue.action;
      segments.push({
        gait: cueGait,
        seconds: closed - cursor,
        distance:
          Math.hypot(
            cue.to.translation.x - cue.from.translation.x,
            cue.to.translation.z - cue.from.translation.z,
          ) * covered,
        turn:
          (Math.abs(cue.to.facingOffsetDeg - cue.from.facingOffsetDeg) *
            Math.PI *
            covered) /
          180,
      });
      cursor = closed;
      gait = cueGait;
    }
    hold(end);
    return segments;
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
    const here: number | null = readGroundHeight(surfaces, point);
    if (here === null) return 0;
    const datum: number | null = readGroundHeight(surfaces, formation.anchor);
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
    if (slot < 0 || slot >= formation.count)
      throw new RangeError(
        `Formation "${formation.id}" slot ${slot} is outside 0..${formation.count - 1}.`,
      );
    // A design laid in blocks places the slot by its block's layout, then the block's facing and offset in the design's frame.
    const blocked: ILocalPoint | null =
      formation.blocks === undefined || formation.blocks.length === 0
        ? null
        : blockPoint(formation, slot);
    const origin: ILocalPoint =
      blocked ??
      localFormationPoint(
        formation,
        slot,
        reform?.fromLayout ?? formation.layout,
      );
    const point: ILocalPoint =
      reform === null || blocked !== null
        ? origin
        : blendLocalPoints(
            origin,
            localFormationPoint(formation, slot, reform.layout),
            reform.progress,
          );
    const radians: number = (formation.facingDeg * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    const x: number = formation.anchor.x + point.x * cosine + point.z * sine;
    const z: number = formation.anchor.z - point.x * sine + point.z * cosine;
    return {
      x,
      y: formation.anchor.y + formationGroundRelief(formation, { x, z }),
      z,
    };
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
  export function placeFormationSlot(
    props: IAutoMoviePlaceFormationSlot.IProps,
  ): IAutoMovieFormationSlotPlacement {
    const placed: IAutoMovieVector3 = transformFormationPoint(
      props.position,
      props.anchor,
      props.unit,
      props.baseFacingDeg,
    );
    const offset: IAutoMovieVector3 = prepareRotateFormationLocalOffset(
      props.baseFacingDeg + props.unit.facingOffsetDeg,
    )(props.member.offset);
    return {
      present: props.member.present,
      position: {
        x: placed.x + offset.x,
        y: placed.y + offset.y,
        z: placed.z + offset.z,
      },
      facingDeg:
        props.facingDeg +
        props.unit.facingOffsetDeg +
        props.member.facingOffsetDeg,
    };
  }

  /**
   * Turn a unit-local displacement into the frame a unit's members are placed
   * in.
   *
   * A member's offset is authored in its unit's own frame: `+x` is the unit's
   * left-to-right and `+z` its front-to-back, whichever way the unit happens to
   * be pointing. {@link transformFormationPoint} rotates a unit's interior by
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
  export function transformFormationBounds(
    bounds: IAutoMovieFormationBounds,
    anchor: IAutoMovieVector3,
    motion: IAutoMovieFormationMotionState,
    baseFacingDeg: number = 0,
  ): IAutoMovieFormationBounds {
    const corners: IAutoMovieVector3[] = [bounds.min.x, bounds.max.x].flatMap(
      (x: number): IAutoMovieVector3[] =>
        [bounds.min.y, bounds.max.y].flatMap((y: number): IAutoMovieVector3[] =>
          [bounds.min.z, bounds.max.z].map(
            (z: number): IAutoMovieVector3 =>
              transformFormationPoint({ x, y, z }, anchor, motion, baseFacingDeg),
          ),
        ),
    );
    return {
      min: {
        x: Math.min(
          ...corners.map((point: IAutoMovieVector3): number => point.x),
        ),
        y: Math.min(
          ...corners.map((point: IAutoMovieVector3): number => point.y),
        ),
        z: Math.min(
          ...corners.map((point: IAutoMovieVector3): number => point.z),
        ),
      },
      max: {
        x: Math.max(
          ...corners.map((point: IAutoMovieVector3): number => point.x),
        ),
        y: Math.max(
          ...corners.map((point: IAutoMovieVector3): number => point.y),
        ),
        z: Math.max(
          ...corners.map((point: IAutoMovieVector3): number => point.z),
        ),
      },
    };
  }

  /** Apply one sampled formation state to a designed world-space point. */
  export function transformFormationPoint(
    point: IAutoMovieVector3,
    anchor: IAutoMovieVector3,
    motion: IAutoMovieFormationMotionState,
    baseFacingDeg: number = 0,
  ): IAutoMovieVector3 {
    const baseRadians: number = (baseFacingDeg * Math.PI) / 180;
    const baseCosine: number = Math.cos(baseRadians);
    const baseSine: number = Math.sin(baseRadians);
    const deltaX: number = point.x - anchor.x;
    const deltaZ: number = point.z - anchor.z;
    const localX: number =
      (deltaX * baseCosine - deltaZ * baseSine) * motion.spacingScale.lateral;
    const localZ: number =
      (deltaX * baseSine + deltaZ * baseCosine) * motion.spacingScale.depth;
    const radians: number =
      ((baseFacingDeg + motion.facingOffsetDeg) * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    return {
      x: anchor.x + motion.translation.x + localX * cosine + localZ * sine,
      y: point.y + motion.translation.y,
      z: anchor.z + motion.translation.z - localX * sine + localZ * cosine,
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
  export function sampleFormationMotion(
    motions: readonly IAutoMovieFormationMotion[],
    formation: string,
    time: number,
  ): IAutoMovieSampledFormationMotion {
    const cues: IAutoMovieFormationMotion[] = motions
      .filter(
        (cue: IAutoMovieFormationMotion): boolean => cue.formation === formation,
      )
      .sort(
        (
          left: IAutoMovieFormationMotion,
          right: IAutoMovieFormationMotion,
        ): number =>
          left.start - right.start ||
          AutoMovieEngineText.compareCodeUnits(left.id, right.id),
      );
    const identity: IAutoMovieSampledFormationMotion = {
      translation: { x: 0, y: 0, z: 0 },
      facingOffsetDeg: 0,
      spacingScale: { lateral: 1, depth: 1 },
      reform: null,
    };
    if (cues.length === 0 || time < cues[0]!.start) return identity;
    // The arrangement the unit is standing in before the next cue moves it: the
    // target of the last cue that finished, held at one, so a unit that
    // re-formed stays re-formed instead of snapping back the moment its cue ends.
    let retained: IAutoMovieSampledFormationMotion = {
      ...cues[0]!.from,
      reform: null,
    };
    for (const cue of cues) {
      if (time < cue.start) return retained;
      if (time < cue.end) {
        const progress: number = AutoMovieEngineMotionSampling.ease(
          cue.easing,
          Math.max(0, Math.min(1, (time - cue.start) / (cue.end - cue.start))),
        );
        return {
          translation: {
            x: AutoMovieEngineEnvelope.lerp(
              cue.from.translation.x,
              cue.to.translation.x,
              progress,
            ),
            y: AutoMovieEngineEnvelope.lerp(
              cue.from.translation.y,
              cue.to.translation.y,
              progress,
            ),
            z: AutoMovieEngineEnvelope.lerp(
              cue.from.translation.z,
              cue.to.translation.z,
              progress,
            ),
          },
          facingOffsetDeg: AutoMovieEngineEnvelope.lerp(
            cue.from.facingOffsetDeg,
            cue.to.facingOffsetDeg,
            progress,
          ),
          spacingScale: {
            lateral: AutoMovieEngineEnvelope.lerp(
              cue.from.spacingScale.lateral,
              cue.to.spacingScale.lateral,
              progress,
            ),
            depth: AutoMovieEngineEnvelope.lerp(
              cue.from.spacingScale.depth,
              cue.to.spacingScale.depth,
              progress,
            ),
          },
          reform:
            cue.layout === undefined
              ? retained.reform
              : {
                  ...(retained.reform === null
                    ? {}
                    : { fromLayout: retained.reform.layout }),
                  layout: cue.layout,
                  progress,
                },
        };
      }
      retained = {
        ...cue.to,
        reform:
          cue.layout === undefined
            ? retained.reform
            : {
                ...(retained.reform === null
                  ? {}
                  : { fromLayout: retained.reform.layout }),
                layout: cue.layout,
                progress: 1,
              },
      };
    }
    return retained;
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
  export function sampleFormationSlotMotion(
    motions: readonly IAutoMovieFormationSlotMotion[],
    formation: string,
    slot: number,
    time: number,
  ): IAutoMovieFormationSlotState {
    const cues: IAutoMovieFormationSlotMotion[] = motions
      .filter(
        (cue: IAutoMovieFormationSlotMotion): boolean =>
          cue.formation === formation && cue.slots.includes(slot),
      )
      .sort(
        (
          left: IAutoMovieFormationSlotMotion,
          right: IAutoMovieFormationSlotMotion,
        ): number =>
          left.start - right.start ||
          AutoMovieEngineText.compareCodeUnits(left.id, right.id),
      );
    if (cues.length === 0 || time < cues[0]!.start)
      return IAutoMovieEngineIdentityFormationSlotState;
    let retained: IAutoMovieFormationSlotState = cues[0]!.from;
    for (const cue of cues) {
      if (time < cue.start) return retained;
      if (time < cue.end) {
        const progress: number = AutoMovieEngineMotionSampling.ease(
          cue.easing,
          Math.max(0, Math.min(1, (time - cue.start) / (cue.end - cue.start))),
        );
        return {
          present: cue.from.present,
          offset: {
            x: AutoMovieEngineEnvelope.lerp(
              cue.from.offset.x,
              cue.to.offset.x,
              progress,
            ),
            y: AutoMovieEngineEnvelope.lerp(
              cue.from.offset.y,
              cue.to.offset.y,
              progress,
            ),
            z: AutoMovieEngineEnvelope.lerp(
              cue.from.offset.z,
              cue.to.offset.z,
              progress,
            ),
          },
          facingOffsetDeg: AutoMovieEngineEnvelope.lerp(
            cue.from.facingOffsetDeg,
            cue.to.facingOffsetDeg,
            progress,
          ),
        };
      }
      retained = cue.to;
    }
    return retained;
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

  interface ICompileFormationStageMarksSlotsEntry {
    rest: IAutoMovieVector3;
    target: IAutoMovieFormationSlotState;
  }

  /*
   * World up, the axis every formation heading turns about.
   */
  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  /*
   * A slot's point in a design laid in blocks: its block's own point by the
   * block's layout (and the block's seed, the design's when absent), turned by
   * the block's facing as the design's facing turns a point, and moved by its
   * offset. A slot beyond the blocks' counts takes the last block's place in
   * order, which the slot range check above already rules out.
   */
  function blockPoint(
    formation: IAutoMovieFormationPlacement,
    slot: number,
  ): ILocalPoint {
    const blocks: NonNullable<IAutoMovieFormationPlacement["blocks"]> =
      formation.blocks!;
    let within: number = slot;
    let b: number = 0;
    while (b + 1 < blocks.length && within >= blocks[b]!.count) {
      within -= blocks[b]!.count;
      ++b;
    }
    const block: NonNullable<IAutoMovieFormationPlacement["blocks"]>[number] =
      blocks[b]!;
    const own: ILocalPoint = localFormationPoint(
      { ...formation, count: block.count, seed: block.seed ?? formation.seed },
      within,
      block.layout,
    );
    const radians: number = ((block.facing ?? 0) * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    return {
      x: (block.offset?.lateral ?? 0) + own.x * cosine + own.z * sine,
      z: (block.offset?.depth ?? 0) - own.x * sine + own.z * cosine,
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
      x: AutoMovieEngineEnvelope.lerp(from.x, to.x, progress),
      z: AutoMovieEngineEnvelope.lerp(from.z, to.z, progress),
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
  ): ILocalPoint {
    const dressing: IDressedFormationPointDressing | undefined = layout.dressing;
    if (dressing === undefined) return point;
    function deviation(salt: number, bound: number): number {
      return bound === 0
        ? 0
        : (AutoMovieEngineMath.seededValue(formation.seed, slot, salt) * 2 -
            1) *
            bound;
    }
    return {
      x: point.x + deviation(0x64726573, dressing.lateral),
      z: point.z + deviation(0x73646570, dressing.depth),
    };
  }

  /*
   * One slot's point in the unit's own frame under the given layout.
   */
  function localFormationPoint(
    formation: IAutoMovieFormationPlacement,
    slot: number,
    layout: IAutoMovieFormationLayout,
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
      return dressedFormationPoint(formation, slot, layout, {
        x: (file - (layout.files - 1) / 2) * layout.spacing.lateral,
        z: rank * layout.spacing.depth,
      });
    }
    if (layout.kind === "wedge") {
      const row: number = Math.floor(Math.sqrt(slot));
      const column: number = slot - row * row - row;
      return dressedFormationPoint(formation, slot, layout, {
        x: column * layout.spacing.lateral,
        z: row * layout.spacing.depth,
      });
    }
    if (layout.kind === "arc") {
      const ratio: number =
        formation.count === 1 ? 0.5 : slot / (formation.count - 1);
      const radians: number = ((ratio - 0.5) * layout.arcDegrees * Math.PI) / 180;
      return dressedFormationPoint(formation, slot, layout, {
        x: Math.sin(radians) * layout.radius,
        z: Math.cos(radians) * layout.radius,
      });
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
