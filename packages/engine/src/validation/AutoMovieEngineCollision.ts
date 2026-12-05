import {
  IAutoMovieBody,
  IAutoMovieCapsuleProxy,
  IAutoMovieInteractionEvent,
  IAutoMovieVector3,
  type IAutoMovieBodyCollisionResult,
  type IAutoMovieClosestSegmentPoints,
  type IAutoMovieCollisionResponse,
  type IAutoMovieContactReceipt,
  type IAutoMovieDetectBodyCollision,
  type IAutoMoviePlacedContact,
  type IAutoMoviePlacedContinuity,
  type IAutoMovieSceneCollision,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieSweptCapsuleCollision,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { readPlacedPhysicalGeometryContact } from "../internal/physical-geometry/readPlacedPhysicalGeometryContact";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineValidation } from "./AutoMovieEngineValidation";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import { DEFAULT_GAIN } from "../internal/collision-validation/DEFAULT_GAIN";
import { DEFAULT_SAMPLE_RATE } from "../internal/validation-shared/DEFAULT_SAMPLE_RATE";
import type { ICollisionComparisons } from "../internal/collision-validation/ICollisionComparisons";
import type { ICollisionGroup } from "../internal/collision-validation/ICollisionGroup";
import type { ICollisionPair } from "../internal/collision-validation/ICollisionPair";
import type { ICollisionRegion } from "../internal/collision-validation/ICollisionRegion";
import type { IPenetration } from "../internal/collision-validation/IPenetration";
import type { IPreparedPart } from "../internal/collision-validation/IPreparedPart";
import type { ISweepCell } from "../internal/collision-validation/ISweepCell";
import type { ISweepSample } from "../internal/collision-validation/ISweepSample";
import type { IWitness } from "../internal/collision-validation/IWitness";
import { activeAllowances } from "../internal/collision-validation/activeAllowances";
import { admissible } from "../internal/collision-validation/admissible";
import { blend } from "../internal/collision-validation/blend";
import { comparePairs } from "../internal/collision-validation/comparePairs";
import { down } from "../internal/collision-validation/down";
import { measureGrip } from "../internal/collision-validation/measureGrip";
import { measureStep } from "../internal/collision-validation/measureStep";
import { measureSupport } from "../internal/collision-validation/measureSupport";
import { measureWitness } from "../internal/collision-validation/measureWitness";
import { prepareGroups } from "../internal/collision-validation/prepareGroups";
import { prepareValidationPose } from "../internal/validation-shared/prepareValidationPose";
import { regionsOf } from "../internal/collision-validation/regionsOf";
import { sample } from "../internal/collision-validation/sample";
import { squaredBoxGap } from "../internal/collision-validation/squaredBoxGap";
import { suggestResponse } from "../internal/collision-validation/suggestResponse";
import { up } from "../internal/collision-validation/up";
import { validateActorCapsules } from "../internal/collision-validation/validateActorCapsules";

/** Detect and measure collisions and contact between placed bodies. */
export namespace AutoMovieEngineCollision {
  /**
   * Sample two capsule-proxy actors and return overlap advice, contact events
   * and an optional response.
   */
  export function detectBodyCollision(
    props: IAutoMovieDetectBodyCollision.IProps,
  ): IAutoMovieBodyCollisionResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const path: string = props.path ?? "$input";
    const sampleRate: number =
      props.sampleRate === undefined ? DEFAULT_SAMPLE_RATE : props.sampleRate;
    const gain: number =
      props.gainDegPerImpulse === undefined
        ? DEFAULT_GAIN
        : props.gainDegPerImpulse;
    const suppressed: boolean = props.physicsIntent !== undefined;

    if (sampleRate <= 0) {
      collector.push(
        "range",
        `${path}.sampleRate`,
        `sampleRate must be > 0, but was ${sampleRate}`,
        sampleRate,
      );
      return {
        validation: collector.toValidation(),
        events: [],
        response: null,
      };
    }

    // Validate every capsule against its actor's rig before sampling, the same
    // precondition validateSelfIntersection enforces on itself. A malformed
    // capsule (bone not on the rig, FK-unreachable, non-distinct endpoints, bad
    // radius) resolves to an undefined world position and a NaN distance (or
    // crashes outright, #1056), and `NaN < minimum` is false, so an unguarded
    // run would drop the overlap in silence. These are structural errors, not
    // physics warnings: return before sampling.
    const topologyA: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.a.skeleton);
    const topologyB: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.b.skeleton);
    const capsulesValid: boolean = [
      validateActorCapsules(props.a, `${path}.a`, topologyA, collector),
      validateActorCapsules(props.b, `${path}.b`, topologyB, collector),
    ].every(Boolean);
    if (!capsulesValid)
      return { validation: collector.toValidation(), events: [], response: null };

    const duration: number = Math.min(
      props.a.motion.duration,
      props.b.motion.duration,
    );
    const times = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
      0,
      duration,
      sampleRate,
    );
    function positions(
      actor: typeof props.a,
      topology: IAutoMovieSkeletonTopology,
    ): IAutoMovieVector3[][] {
      const read = prepareValidationPose(actor, topology);
      return times.map((t) => {
        const positions: IAutoMovieVector3[] = [];
        for (const bone of read(t))
          positions[AutoMovieEngineBoneIndex[bone.bone]] = bone.worldPosition;
        return positions;
      });
    }
    const posesA = positions(props.a, topologyA);
    const posesB = positions(props.b, topologyB);
    const endpoints = ({ from, to, radius }: IAutoMovieCapsuleProxy) => ({
      from,
      first: AutoMovieEngineBoneIndex[from],
      last: AutoMovieEngineBoneIndex[to],
      radius,
    });
    const capsulesA = props.a.capsules.map(endpoints);
    const capsulesB = props.b.capsules.map(endpoints);
    const pairs = capsulesA.flatMap((first) =>
      capsulesB.map((second) => ({
        first,
        second,
        minimum: first.radius + second.radius,
      })),
    );

    const penetrations: IPenetration[] = [];
    times.forEach((time: number, frame: number): void => {
      for (const { first: ca, second: cb, minimum } of pairs) {
        const closest: IAutoMovieClosestSegmentPoints =
          AutoMovieEngineMath.closestPointsBetweenSegments(
            posesA[frame]![ca.first]!,
            posesA[frame]![ca.last]!,
            posesB[frame]![cb.first]!,
            posesB[frame]![cb.last]!,
          );
        if (closest.distance < minimum)
          penetrations.push({
            frame,
            time,
            from: ca.from,
            otherFrom: cb.from,
            depth: minimum - closest.distance,
            pointA: closest.pointA,
            pointB: closest.pointB,
          });
      }
    });

    const events: IAutoMovieInteractionEvent[] = penetrations.map(
      (
        pen: IPenetration,
        i: number,
      ): {
        id: string;
        kind: "contact";
        source: "sampledProximity";
        time: number;
        actor: string;
        target: string;
        object: null;
        point: IAutoMovieVector3;
        actionIndex: null;
        reaction: null;
      } => ({
        id: `contact:${i}`,
        kind: "contact",
        source: "sampledProximity",
        time: pen.time,
        actor: props.a.node,
        target: props.b.node,
        object: null,
        point: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(pen.pointA, pen.pointB),
          0.5,
        ),
        actionIndex: null,
        reaction: null,
      }),
    );

    if (suppressed || penetrations.length === 0)
      return { validation: collector.toValidation(), events, response: null };

    penetrations.forEach((pen: IPenetration, i: number): void => {
      collector.warn(
        "physics",
        `${path}.contacts[${i}].distance`,
        `bodies "${props.a.node}" and "${props.b.node}" overlap by ${AutoMovieEngineMath.roundToThousandths(pen.depth)}m at t=${AutoMovieEngineMath.roundToThousandths(pen.time)}s`,
        pen.depth,
        pen.depth,
      );
    });

    // Geometry is already observed. Only a requested response needs authored
    // physical quantities; report both actors' faults without inventing them.
    const beforeResponseAdmission: number = collector.items.length;
    for (const [side, actor] of [
      ["a", props.a],
      ["b", props.b],
    ] as const) {
      const body: IAutoMovieBody | null = actor.body;
      const bodyPath: string = `${path}.${side}.body`;
      if (body === null || body === undefined) {
        collector.push(
          "type",
          bodyPath,
          `actor "${actor.node}" needs an authored physical body with mass and restitution before a collision response can be suggested`,
          body,
        );
        continue;
      }
      if (body.mass <= 0)
        collector.push(
          "range",
          `${bodyPath}.mass`,
          `body "${actor.node}" needs a positive authored mass in kilograms`,
          body.mass,
        );
      if (body.restitution === undefined)
        collector.push(
          "type",
          `${bodyPath}.restitution`,
          `body "${actor.node}" needs an explicitly authored or calibrated body restitution parameter before a collision response can be suggested`,
          body.restitution,
        );
      else
        collector.range(
          `${bodyPath}.restitution`,
          body.restitution,
          0,
          1,
          "body restitution",
        );
    }
    if (collector.items.length !== beforeResponseAdmission)
      return { validation: collector.toValidation(), events, response: null };

    const response: IAutoMovieCollisionResponse = suggestResponse(
      props,
      penetrations,
      sampleRate,
      posesA,
      posesB,
      gain,
    );
    return { validation: collector.toValidation(), events, response };
  }

  /**
   * Measure external interpenetration from the film owner's evaluated parts.
   *
   * Same-layer paths, explicit group ownership and exact pair exclusions govern
   * comparisons. The widest candidate search sorts world group bounds on X and
   * stops at a separating frontier. An excluded pair still spends the visit
   * that identifies it. Optional region bounds are built and compared only for
   * groups that overlap another group. The initialized convex query measures
   * surviving supported pairs without resampling the film. Tangency,
   * native-precision uncertainty and any overlap involving an enclosing or
   * proxy solid are candidates; separation of an enclosing solid proves
   * clearance.
   *
   * @param props Current world parts, local time, supplied convex query and
   *   work budget.
   * @param exclusions Declared part path pairs, indexed in both directions.
   * @returns Stable measured findings, comparison counts and remaining
   *   coverage.
   */
  export function measureSceneCollision(
    props: IAutoMovieSceneCollision.IProps,
    exclusions?: ReadonlyMap<string, ReadonlySet<string>>,
  ): IAutoMovieSceneCollision.IResult {
    if (props.maxComparisons < 0)
      throw new Error("Invalid scene collision time or comparison budget");

    const allowances: ReadonlyMap<string, ReadonlyMap<string, number>> =
      activeAllowances(props.allowances ?? [], props.seconds);
    const unboundedParts: string[] = [];
    const proxyParts: string[] = [];
    const internalGroups: Map<string, IAutoMovieSceneCollision.IGroup> = new Map();
    const groups: ICollisionGroup[] = prepareGroups(
      props.parts,
      props.refinement === "region",
      unboundedParts,
      proxyParts,
      internalGroups,
    );
    const findings: IAutoMovieSceneCollision.IFinding[] = [];
    const unavailablePairs: ICollisionPair[] = [];
    const compared: ICollisionComparisons = {
      groups: 0,
      regions: 0,
      parts: 0,
      shapes: 0,
    };
    let remaining: number = props.maxComparisons;
    let budgetExhausted: boolean = false;

    /*
     * Account for an actual attempted comparison, before reading its result.
     */
    function spend(kind: keyof typeof compared): boolean {
      if (remaining === 0) {
        budgetExhausted = true;
        return false;
      }
      --remaining;
      ++compared[kind];
      return true;
    }

    /*
     * Refine a surviving group or region with the common leaf predicate.
     */
    function visitParts(
      left: ICollisionRegion,
      right: ICollisionRegion,
      partExclusions: typeof exclusions,
    ): void {
      for (const a of left.parts) {
        const excluded: ReadonlySet<string> | undefined = partExclusions?.get(
          a.source.id,
        );
        for (const b of right.parts) {
          if (!spend("parts")) return;
          if (excluded?.has(b.source.id) === true) continue;
          if (!AutoMovieEngineGeometry.subjectBoxesOverlap(a.bounds, b.bounds)) continue;
          const [first, second]: [IPreparedPart, IPreparedPart] =
            AutoMovieEngineText.compareCodeUnits(a.source.id, b.source.id) < 0
              ? [a, b]
              : [b, a];
          const allowance: number | null =
            allowances.get(first.source.id)?.get(second.source.id) ?? null;
          const firstShape: IAutoMovieSceneCollision.IPart["geometry"] = first.source.geometry;
          const secondShape: IAutoMovieSceneCollision.IPart["geometry"] = second.source.geometry;
          if (firstShape?.kind !== "shape" || secondShape?.kind !== "shape") {
            findings.push({
              first: first.source.id,
              second: second.source.id,
              seconds: props.seconds,
              basis: "envelope",
              status: "candidate",
              separation: null,
              point: null,
              allowance,
            });
            continue;
          }
          if (!spend("shapes")) return;
          const margin: number = Math.max(first.margin, second.margin);
          const pair: ICollisionPair = {
            first: first.source.id,
            second: second.source.id,
          };
          let contact: IAutoMovieContactReceipt | null;
          try {
            contact =
              first.shape?.collider === firstShape.collider &&
              second.shape?.collider === secondShape.collider
                ? readPlacedPhysicalGeometryContact(
                    props.geometry,
                    first.shape,
                    second.shape,
                    props.seconds,
                    margin,
                  )
                : props.geometry.contact(
                    firstShape.collider,
                    secondShape.collider,
                    props.seconds,
                    margin,
                  );
          } catch (_error) {
            unavailablePairs.push(pair);
            continue;
          }
          if (contact === null) continue;

          if (contact.separation > margin) continue;
          const basis: "displayed" | "proxy" =
            firstShape.basis === "displayed" && secondShape.basis === "displayed"
              ? "displayed"
              : "proxy";
          const penetration: number = -contact.separation;
          const limit: number = allowance ?? 0;
          let status: IAutoMovieSceneCollision.IFinding["status"] = "candidate";
          if (basis === "proxy") {
            if (penetration > margin) status = "proxy";
          } else if (penetration - margin > limit) status = "confirmed";
          else if (
            allowance !== null &&
            penetration > margin &&
            penetration + margin <= limit
          )
            status = "permitted";
          findings.push({
            ...pair,
            seconds: props.seconds,
            basis,
            status,
            separation: contact.separation,
            point: { ...contact.point },
            allowance,
          });
        }
      }
    }

    /*
     * Visit region pairs only when refinement was requested, building them on
     * first overlap.
     */
    function visitGroupPair(left: ICollisionGroup, right: ICollisionGroup): void {
      const partExclusions: typeof exclusions =
        left.parts.length === 1 && right.parts.length === 1
          ? undefined
          : exclusions;
      if (left.regions === null || right.regions === null) {
        visitParts(left, right, partExclusions);
        return;
      }
      const leftRegions: ICollisionRegion[] = (left.regions ??= regionsOf(left.parts));
      const rightRegions: ICollisionRegion[] = (right.regions ??= regionsOf(right.parts));
      for (const a of leftRegions)
        for (const b of rightRegions) {
          if (!spend("regions")) return;
          if (AutoMovieEngineGeometry.subjectBoxesOverlap(a.bounds, b.bounds))
            visitParts(a, b, partExclusions);
          if (budgetExhausted) return;
        }
    }

    for (const [index, left] of groups.entries()) {
      const excluded: ReadonlySet<string> | undefined =
        left.parts.length === 1
          ? exclusions?.get(left.parts[0]!.source.id)
          : undefined;
      for (let other: number = index + 1; other < groups.length; ++other) {
        const right: ICollisionGroup = groups[other]!;
        if (!spend("groups")) break;
        if (right.bounds.min.x > left.bounds.max.x) break;
        // As in Jolt 7f019b736a52 (QuadTree::FindCollidingPairs, MIT), apply
        // the exact pair filter before the final overlap test for two leaves.
        if (
          excluded !== undefined &&
          right.parts.length === 1 &&
          excluded.has(right.parts[0]!.source.id)
        )
          continue;
        if (AutoMovieEngineGeometry.subjectBoxesOverlap(left.bounds, right.bounds))
          visitGroupPair(left, right);
        if (budgetExhausted) break;
      }
      if (budgetExhausted) break;
    }

    return {
      findings: findings.sort(comparePairs),
      unboundedParts: unboundedParts.sort(AutoMovieEngineText.compareCodeUnits),
      proxyParts: proxyParts.sort(AutoMovieEngineText.compareCodeUnits),
      unavailablePairs: unavailablePairs.sort(comparePairs),
      internalGroups: [...internalGroups.values()].sort(
        (a: IAutoMovieSceneCollision.IGroup, b: IAutoMovieSceneCollision.IGroup): number =>
          AutoMovieEngineText.compareCodeUnits(a.id, b.id) ||
          AutoMovieEngineText.compareCodeUnits(a.kind, b.kind),
      ),
      budgetExhausted,
      compared,
    };
  }

  /**
   * Find a sampled depth violation or prove clearance for a certified affine
   * capsule pair, with explicit work and numerical limits.
   *
   * The swept centreline bounds use both endpoints at each end of a cell. Every
   * point of an affine moving segment is a convex combination of those four
   * inputs. Separation of the resulting axis-aligned boxes supplies a lower
   * distance bound. Each ambiguous cell can contribute a sampled witness and
   * split into two cells. The existing segment query only chooses points to
   * verify. Its rounded distance cannot certify a clear interval.
   *
   * @param props A single admitted source interval with no interior trajectory
   *   or allowance knot.
   * @returns Clearance, one sampled violation with its local bracket, or
   *   explicitly incomplete coverage.
   */
  export function measureSweptCapsuleCollision(
    props: IAutoMovieSweptCapsuleCollision.IProps,
  ): IAutoMovieSweptCapsuleCollision.IResult {
    if (
      props.endSeconds <= props.startSeconds ||
      props.maxPenetration < 0 ||
      props.maxIntervals < 0
    )
      throw new Error("Invalid swept collision clock or work limit");

    const { first, second } = props;
    if (first === null || second === null)
      return { success: false, reason: "unsupported-motion", compared: 0 };
    if (!admissible(first) || !admissible(second))
      throw new Error("Invalid affine collision capsule");

    const basis: "displayed" | "proxy" =
      first.basis === "displayed" && second.basis === "displayed"
        ? "displayed"
        : "proxy";
    const radius: number = first.radius + second.radius;

    const upper: number = up(up(radius) - props.maxPenetration);
    const lower: number = Math.max(
      0,
      down(down(radius) - props.maxPenetration),
    );
    if (upper <= 0) return { success: true, type: "clear", basis, compared: 0 };
    const upperSquared = up(upper * upper);
    const firstShare = first.radius / radius;

    const cells: ISweepCell[] = [
      {
        start: sample(first, second, 0),
        end: sample(first, second, 1),
      },
    ];
    let compared: number = 0;
    for (let index: number = 0; index < cells.length; ++index) {
      if (compared === props.maxIntervals)
        return { success: false, reason: "budget", compared };

      const cell: ISweepCell = cells[index]!;
      ++compared;
      if (squaredBoxGap(cell) > upperSquared) continue;

      const fraction: number = (cell.start.at + cell.end.at) / 2;
      const startSeconds: number = blend(
        props.startSeconds,
        props.endSeconds,
        cell.start.at,
      );
      const endSeconds: number = blend(
        props.startSeconds,
        props.endSeconds,
        cell.end.at,
      );
      const seconds: number = blend(
        props.startSeconds,
        props.endSeconds,
        fraction,
      );
      if (seconds <= startSeconds || seconds >= endSeconds)
        return { success: false, reason: "precision", compared };

      const middle: ISweepSample = sample(first, second, fraction);
      let witness: IWitness | null;
      try {
        const nearest: IAutoMovieClosestSegmentPoints =
          AutoMovieEngineMath.closestPointsBetweenSegments(
            middle.first[0].value,
            middle.first[1].value,
            middle.second[0].value,
            middle.second[1].value,
          );
        witness = measureWitness(
          middle,
          nearest,
          lower,
          radius,
          firstShare,
        );
      } catch (_error) {
        return { success: false, reason: "precision", compared };
      }

      if (witness !== null)
        return {
          success: true,
          type: basis === "displayed" ? "confirmed" : "proxy",
          seconds,
          startSeconds,
          endSeconds,
          ...witness,
          compared,
        };

      cells.push(
        { start: cell.start, end: middle },
        { start: middle, end: cell.end },
      );
    }
    return { success: true, type: "clear", basis, compared };
  }

  /**
   * Measure a support or grip using already placed observations at one film
   * instant. Support gives signed normal gap and tangential slip in metres.
   * Grip gives position separation in metres and the shortest orientation
   * separation in radians. An absent sample leaves the check unsupported.
   * Invalid observations or limits produce findings without measurements.
   */
  export function measurePlacedContact(
    props: IAutoMoviePlacedContact.IProps,
  ): IAutoMoviePlacedContact.IResult {
    if (props.sample === undefined)
      return { success: false, type: "unsupported" };
    return props.kind === "support"
      ? measureSupport(props, props.sample)
      : measureGrip(props, props.sample);
  }

  /**
   * Check one raw placed transform, a declared continuous pair, or a custody
   * rule. The timeline owner supplies actual endpoints in film presentation
   * seconds. Equal times are allowed for a required seam. A known cut or
   * declared discontinuity excludes only the pair comparison. Unavailable
   * observations leave coverage unsupported.
   */
  export function measurePlacedContinuity(
    props: IAutoMoviePlacedContinuity.IProps,
  ): IAutoMoviePlacedContinuity.IResult {
    if (props.kind === "step") return measureStep(props);

    const { path } = props;
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    if (props.kind === "transform") {
      if (props.observation === undefined)
        return { success: false, type: "unsupported" };
      if (props.observation.kind === "present")
        AutoMovieEngineValidation.validateTransformScalars({
          transform: props.observation.transform,
          path,
          label: "placed transform",
          collector,
        });
      else
        collector.push(
          "coverage",
          path,
          "required placed transform is missing",
          undefined,
        );
    } else {
      if (props.holder === undefined)
        return { success: false, type: "unsupported" };
      if (props.allowed.length === 0)
        collector.push(
          "type",
          `${path}.allowed`,
          "custody rule must allow at least one holder or a free prop",
          props.allowed,
        );
      else if (!props.allowed.includes(props.holder))
        collector.push(
          "temporal",
          `${path}.holder`,
          "holder must be allowed by the active custody rule",
          props.holder,
        );
    }
    return { success: true, violations: collector.items };
  }
}
