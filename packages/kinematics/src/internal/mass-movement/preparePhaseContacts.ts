import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieRigLink,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { directionsBetween } from "../frame-moving/directionsBetween";
import type { IFrameRates } from "../least-work/IFrameRates";
import { assumedMasses } from "../mass-leading/assumedMasses";
import { prepareNamed } from "../rig-asking/prepareNamed";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { takeStaged } from "../staged-answers/takeStaged";
import { keptValues } from "../staging-reading/keptValues";
import { listAtoms } from "../staging-reading/listAtoms";
import { pairFriction } from "../staging-reading/pairFriction";
import { relationMomentStart } from "../staging-reading/relationMomentStart";
import type { IRollingPair } from "../surface-rolling/IRollingPair";
import { seePair } from "../surface-rolling/seePair";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { ContactSlip } from "./ContactSlip";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IContactRound } from "./IContactRound";
import type { IMovementSource } from "./IMovementSource";
import type { IMovingContact } from "./IMovingContact";
import type { IPhaseContactReader } from "./IPhaseContactReader";
import type { IPreparedTouch } from "./IPreparedTouch";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import type { RateBound } from "./RateBound";
import type { SlipBend } from "./SlipBend";
import { boundSlipBend } from "./boundSlipBend";
import { changesDuring } from "./changesDuring";
import { collectPhaseLinks } from "./collectPhaseLinks";
import { completeSide } from "./completeSide";
import { firstContactPieces } from "./firstContactPieces";
import { followContact } from "./followContact";
import { listContactSpans } from "./listContactSpans";
import { listMovementKnots } from "./listMovementKnots";
import { outlineContactArea } from "./outlineContactArea";
import { placeRelationSide } from "./placeRelationSide";
import { placeRelationSites } from "./placeRelationSites";
import { prepareContactInputs } from "./prepareContactInputs";
import { preparePhasePlacing } from "./preparePhasePlacing";
import { prepareRollingBend } from "./prepareRollingBend";
import { readContactAt } from "./readContactAt";
import { readContactPass } from "./readContactPass";
import { readContactSliding } from "./readContactSliding";
import { readSpanRates } from "./readSpanRates";
import { refuseMass } from "./refuseMass";
import { seeRolling } from "./seeRolling";
import { takeRelationSide } from "./takeRelationSide";
import { traceContactSlides } from "./traceContactSlides";

const SERVICE: string = "AutoMovieKinematicsContactReading.read";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Prepare phase topology, knots, and shared per-`(body, second, side)` kinematics once for an
 * immutable `(phase, bodies)` group.
 *
 * Dynamic slip semantics remain exact at every queried `second`: `slides` are never frozen across
 * the phase when the contact anchor `(own, upright)` on the bearer changes, while repeated slip
 * probes on the phase knot grid share body tree sweeps and side placements across contacts and
 * outer samples.
 *
 * @param select Share immutable shapes with other contact and distance readers of this motion.
 * @param once Read one pose only. Skip preparing pairs for later poses.
 * @param shared Readers for the same staging, schedule and pieces across phases.
 */
export function preparePhaseContacts(
  props: Omit<AutoMovieKinematicsContactReading.IProps, "second" | "side">,
  select?: IPreparedTouch["select"],
  once: boolean = false,
  shared = prepareContactInputs(props),
): IPhaseContactReader {
  const { staging, schedule, pieces, bodies, phase, slips = true } = props;
  const { surfaces } = shared;
  let prepare: IPreparedTouch["select"] | undefined = select;
  const {
    interval,
    relations,
  }: {
    readonly interval: IAutoMovieMotionInterval;
    readonly relations: Int32Array;
  } = schedule.phases[phase]!;
  const { tolerance } = staging.staging;
  const lasts: boolean = interval.end > interval.start;
  const bodySet: ReadonlySet<number> = new Set(bodies);
  const relationSides: (readonly [IRelationSide, IRelationSide])[] = [];
  let movingBodies: Set<number> | undefined;

  // Prepare immutable relation topology, materials, load curves, knots, and finding-freedom once.
  const entries: IPhaseEntry[] = [];
  const declared = prepareNamed<IAutoMovieRigLink>();
  const material = prepareNamed<IAutoMovieRigMaterial>();
  const solid = prepareNamed<IAutoMovieRigSolid>();
  const solidOf = (
    { body, link }: IRelationSide,
    site: IAutoMovieRigSite | null,
  ) => {
    if (site?.surface.type !== "solid") return undefined;
    const { rig } = staging.bodies[body]!;
    const own = declared(rig.rig.links, rig.links[link]!.id);
    return solid(own?.solids, site.surface.solid);
  };
  for (const relation of relations) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[relation]!;
    const { statement, frames }: IAutoMovieResolvedStatement = resolved;
    if (statement.type !== "relation") continue;
    const staticFindings: StagedFinding[] = [];
    const left: takeRelationSide.Pending | null = takeRelationSide.prepare(staging, frames[0]!, staticFindings);
    const right: takeRelationSide.Pending | null = takeRelationSide.prepare(staging, frames[1]!, staticFindings);
    if (!left || !right) {
      if (staticFindings.length > 0)
        entries.push({ kind: "findings", findings: staticFindings });
      continue;
    }
    const first: boolean = left.bodies.some((body) => bodySet.has(body));
    const last: boolean = right.bodies.some((body) => bodySet.has(body));
    if (first === last) {
      if (staticFindings.length > 0)
        entries.push({ kind: "findings", findings: staticFindings });
      continue;
    }
    const a: IRelationSide = takeRelationSide.complete(left);
    const b: IRelationSide = takeRelationSide.complete(right);
    const sides: readonly [IRelationSide, IRelationSide] = [a, b];
    const borne: 0 | 1 = first ? 0 : 1;
    if (sides[borne].bodies.some((body) => !bodySet.has(body))) {
      staticFindings.push(
        ...refuseMass(
          SERVICE,
          "conflict",
          relation,
          "Two sides that belong to different bodies",
          `One frame of relation ${relation} is placed by bodies that are borne and by others that are not, so no side of it is the one that bears, and it bears nothing.`,
          "Name frames of the one side by the bodies that are borne alone.",
        ).errors,
      );
      entries.push({ kind: "findings", findings: staticFindings });
      continue;
    }

    const order: readonly [IRelationSide, IRelationSide] = borne
      ? sides
      : [sides[1], sides[0]];
    const siteOf = (sideObj: IRelationSide): IAutoMovieRigSite | null =>
      sideObj.body < 0 || sideObj.site < 0
        ? null
        : (staging.bodies[sideObj.body]!.rig.rig.sites?.[sideObj.site] ?? null);
    const siteA: IAutoMovieRigSite | null = siteOf(a);
    const siteB: IAutoMovieRigSite | null = siteOf(b);
    const hold = statement.hold ?? siteA?.holds ?? siteB?.holds ?? {};
    // With no translational constraint there is no reaction to locate.
    if (hold.x?.type === "open" && hold.y?.type === "open" && hold.z?.type === "open") {
      if (staticFindings.length) entries.push({ kind: "findings", findings: staticFindings });
      continue;
    }
    const matOf = (
      sideObj: IRelationSide,
      site: IAutoMovieRigSite | null,
    ): IAutoMovieRigMaterial | undefined =>
      site?.material !== undefined
        ? material(
            staging.bodies[sideObj.body]!.rig.rig.materials,
            site.material,
          )
        : undefined;
    const one: IAutoMovieRigMaterial | undefined = matOf(a, siteA);
    const two: IAutoMovieRigMaterial | undefined = matOf(b, siteB);
    const friction: number | null = statement.friction ??
      pairFriction(one, two) ??
      null;
    const slidingFriction: number | null =
      statement.friction === undefined || resolved.materialFriction === true
        ? readContactSliding(one, two)
        : statement.friction;

    const loadLimits: readonly number[] = [siteA, siteB].flatMap(
      (site) => site?.load ?? [],
    );
    const pullLimits: readonly number[] = [siteA, siteB].flatMap(
      (site) => site?.pull ?? [],
    );
    const mostLimit: number | null =
      loadLimits.length > 0 ? Math.min(...loadLimits) : null;
    const pullLimit: number | null =
      pullLimits.length > 0 ? Math.min(...pullLimits) : null;

    const preparedLoad: IPreparedLoad = prepareLoad(
      resolved,
      schedule.seconds,
      interval,
    );
    const loadMissingWarning: StagedFinding | null =
      preparedLoad.kind === "missing" && statement.load?.type === "force"
        ? {
            ...refuseMass(
              SERVICE,
              "missing",
              relation,
              "A force that is stated at some second",
              `No key of the force of relation ${relation} ever comes, so its load is taken as open.`,
              "Key the force at a moment that comes, or state one number.",
            ).errors[0]!,
            severity: "warning",
          }
        : null;

    const translationAxes: readonly (readonly ["x" | "y" | "z", IAutoMovieVector3])[] = [
      ["x", { x: 1, y: 0, z: 0 }],
      ["y", { x: 0, y: 1, z: 0 }],
      ["z", { x: 0, y: 0, z: 1 }],
    ];
    const openLocalAxes: readonly IAutoMovieVector3[] = translationAxes
      .filter(([name]) => hold[name]?.type === "open")
      .map(([, axis]) => axis);
    const slidingLocalAxes: readonly IAutoMovieVector3[] = translationAxes
      .filter(([name]) => {
        const direction = hold[name];
        if (direction === undefined) return false;
        if (direction.type === "open" || direction.type === "bounded")
          return true;
        return (
          direction.type === "held" &&
          direction.value !== undefined &&
          typeof direction.value !== "number"
        );
      })
      .map(([, axis]) => axis);
    const slipKnown: boolean = slips && lasts && slidingLocalAxes.length > 0 &&
      friction !== null && friction < Infinity &&
      isKnownSlipSide(order[0]) && isKnownSlipSide(order[1]);

    const limits: IAutoMovieTolerance = {
      distance: statement.tolerance?.distance ?? tolerance.distance,
      angle: statement.tolerance?.angle ?? tolerance.angle,
      time: statement.tolerance?.time ?? tolerance.time,
    };
    const distanceTolerance: number = limits.distance;
    const holdsAllTranslations: boolean =
      statement.meet === "frames" &&
      translationAxes.every(([name]) => {
        const direction = hold[name];
        return (
          direction === undefined ||
          direction.type === "held" ||
          direction.type === "kept"
        );
      });
    const openRotation: boolean = (["turnX", "turnY", "turnZ"] as const).some(
      (name) => hold[name]?.type === "open",
    );
    // Without either site there is no footprint. A rigid joint between
    // two links still transmits moments about all three axes. A hinge,
    // guide or a prescribed load retains its own force constraints.
    const rigid = holdsAllTranslations && !a.slides && !b.slides &&
      a.link >= 0 && b.link >= 0 && !siteA && !siteB && !statement.load &&
      (["x", "y", "z", "turnX", "turnY", "turnZ"] as const).every((name) => {
        const direction = hold[name];
        return !direction || direction.type === "kept" || (direction.type === "held" &&
          (direction.value === undefined || typeof direction.value === "number"));
      });
    const isFrameJoint: boolean = rigid || (holdsAllTranslations &&
      (isOffSiteSurface(a, siteA, distanceTolerance) ||
        isOffSiteSurface(b, siteB, distanceTolerance)));
    // Between flat faces the slip counts from the relative place at first contact.
    // A round face instead rolls from point to point.
    const anchored = statement.meet === "surfaces" &&
      siteA?.surface.type === "patch" && siteB?.surface.type === "patch"
      ? (["x", "z"] as const).filter((name) => {
        const direction = hold[name];
        return !direction || (direction.type === "held" && (direction.value ?? 0) === 0);
      }) : [];
    const plant = anchored.length === 2;
    const rested = resolved.rests?.every((rest) => rest !== null) === true;
    const turns = openRotation || (["turnX", "turnY", "turnZ"] as const).some((name) => {
      const direction = hold[name];
      return direction?.type === "bounded" || (direction?.type === "held" &&
        direction.value !== undefined && typeof direction.value !== "number");
    });
    const pivots = turns && !isFrameJoint && (statement.meet === "surfaces"
      ? rested || plant
      : holdsAllTranslations);

    relationSides.push(sides);
    entries.push({
      kind: "relation",
      relation,
      staticFindings,
      sides,
      sites: [siteA, siteB],
      solids: [solidOf(a, siteA), solidOf(b, siteB)],
      borne,
      order,
      limits,
      friction,
      slidingFriction,
      mostLimit,
      pullLimit,
      preparedLoad,
      loadMissingWarning,
      isSurfaces: statement.meet === "surfaces",
      isFrameJoint,
      openRotation,
      pivots,
      anchored: rested ? [] : anchored,
      frames: [frames[0]!, frames[1]!],
      weighed: [],
      openLocalAxes,
      slidingLocalAxes,
      roundComputed: false,
      round: null,
      knots: null,
      slipKnown,
      anchor: null,
      slipGrid: [],
      roundUnknown: false,
      roundUnproved: false,
      roundSlidesComputed: false,
      roundSlides: [],
      roundPassComputed: false,
      roundPass: undefined,
    });
  }

  if (!relationSides.length) {
    const findings: readonly StagedFinding[] = entries.flatMap((entry) =>
      entry.kind === "findings" ? entry.findings : [],
    );
    const empty = () => answerWith([], findings);
    return { readAt: empty, readInstant: empty };
  }
  const lookup = shared.lookup();
  const phaseLinks: ReadonlyMap<number, Int32Array | null> | undefined =
    collectPhaseLinks(staging, pieces, interval, relationSides, lookup.byBody);
  const phaseKnots: Set<number> = new Set([interval.start, interval.end]);
  const placingAt = preparePhasePlacing(
    SERVICE,
    staging,
    pieces,
    entries.some((entry) => entry.kind === "relation" && entry.slipKnown),
    phaseLinks,
    phaseKnots,
    undefined,
    lookup.byBody,
  );

  const spans = new Map<IAutoMovieResolvedFrame, ReturnType<typeof listContactSpans>>();
  // Whoever hands its weigher over tells what that one assumes. A lone reader tells it here.
  const ownWeigh: ReturnType<typeof prepareWeights> | null = props.weigh ? null : prepareWeights();
  const source: IMovementSource = {
    staging, schedule, pieces, phase, placingAt,
    lookup: shared.lookup,
    heldFrames: new Map(),
    declared: shared.declared,
    firstOf: shared.firstOf,
    spansOf: (side) => {
      let known = spans.get(side.frame);
      if (!known) {
        known = listContactSpans(staging, pieces, interval, side, lookup.byBody);
        spans.set(side.frame, known);
        for (const { stretch } of known) phaseKnots.add(stretch.end);
      }
      return known;
    },
    weigh: props.weigh ?? ownWeigh!,
    carriersAt: shared.carriersAt,
    carriers: () => shared.carriersAt(phase),
    resting: shared.resting,
  };
  for (const entry of entries) {
    if (entry.kind !== "relation") continue;
    // Which side bears follows from the named bodies. How a side moves follows from all that it weighs.
    const { sides, borne } = entry;
    const whole: readonly [IRelationSide, IRelationSide] = [completeSide(source, sides[0]), completeSide(source, sides[1])];
    entry.sides = whole;
    entry.order = borne ? whole : [whole[1], whole[0]];
    if (ownWeigh && (whole[0].weighed || whole[1].weighed))
      entry.weighed = [...new Set(whole.flatMap((one) => one.weighed ?? []))].sort((a, b) => a - b);
  }

  /** Tell once in an answer what is assumed of the masses of a body that it weighs. */
  function tellAssumed(body: number, told: Set<number>, findings: StagedFinding[]): void {
    if (!ownWeigh || told.has(body)) return;
    told.add(body);
    for (const finding of assumedMasses(staging.bodies[body]!.rig, { weighRig: ownWeigh }))
      findings.push({ ...finding, segments: ["bodies", body] });
  }

  // The preceding phase may use another holder. Its sweep cannot use
  // the link mask prepared for this phase. Share each reference time
  // across relations, but never with a placement on the opposite side.
  let history: ReturnType<typeof preparePhasePlacing> | undefined;
  const remembered = new Map<number, IBodyPlacing>();
  for (const entry of entries) {
    if (entry.kind !== "relation" || entry.sides.some((one) => one.slides)) continue;
    const resolved = staging.statements[entry.relation]!;
    if (entry.isSurfaces) {
      if (!entry.anchored.length) continue;
      const at = schedule.seconds[resolved.from]!;
      const place = at === interval.start
        ? placingAt(interval, at, false, "right")
        : (history ??= preparePhasePlacing(SERVICE, staging, pieces, false, undefined, undefined, undefined, lookup.byBody))(interval, at, false, "right");
      // Before the first pose solve a limb may have no movement yet.
      if (entry.sides.some(({ body }) => body >= 0 && !staging.bodies[body]!.fixed && !place.piece?.(body)?.place))
        continue;
      const pair = placePair(source, entry.sides, place, at);
      if (pair) {
        const { x, z } = AutoMovieGeometryRigidTransform.prepareLocalPoint(pair[0].at)(pair[1].at.position);
        const held = new Map<number, number>();
        for (const axis of entry.anchored)
          if (axis === "x") held.set(0, x);
          else held.set(2, z);
        entry.kept = held;
      }
      continue;
    }
    const { statement } = resolved;
    if (statement.type !== "relation" || !statement.hold ||
      !Object.values(statement.hold).some((one) => one?.type === "kept")) continue;
    const byMoment = new Map<number, Float64Array>();
    const held = new Map<number, number>();
    const findings: StagedFinding[] = [];
    for (const { moment, of } of keptValues(listAtoms(resolved))) {
      if (of.type !== "direction") continue;
      const at = schedule.seconds[moment]!;
      if (at === Infinity) continue;
      let six = byMoment.get(at);
      if (!six) {
        let placing = remembered.get(at);
        if (!placing) {
          history ??= preparePhasePlacing(SERVICE, staging, pieces, false, undefined, undefined, undefined, lookup.byBody);
          const state = history(interval, at, false, at === schedule.seconds[0] ? "right" : "left");
          placing = {
            begun: state.begun,
            side: at === schedule.seconds[0] ? "right" : "left",
            now: (body) => {
              const own = staging.bodies[body]!;
              if (!own.start || schedule.seconds[own.from] !== at) return state.now(body);
              // A newly introduced body has no incoming piece. Its
              // declared start supplies the missing side of the cut.
              return state.begun(body);
            },
          };
          remembered.set(at, placing);
        }
        const frames = entry.frames.map((frame) => takeStaged(
          placeRelationSide(SERVICE, source, frame, placing!.now, at, placing!.side), findings,
        ));
        if (!frames[0] || !frames[1]) break;
        six = directionsBetween(frames[0].at, frames[1].at);
        byMoment.set(at, six);
      }
      const axis = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.indexOf(of.direction);
      held.set(axis, six[axis]!);
    }
    entry.kept = held;
    if (findings.length) entry.staticFindings = [...entry.staticFindings, ...findings];
  }

  function placePair(
    movement: IMovementSource,
    order: readonly [IRelationSide, IRelationSide],
    { now, side }: IBodyPlacing,
    at: number,
  ): IPlacedPair | null {
    const bearer = placeRelationSide(SERVICE, movement, order[0].frame, now, at, side);
    if (!bearer.success) return null;
    const other = placeRelationSide(SERVICE, movement, order[1].frame, now, at, side);
    return other.success ? [bearer.value, other.value] : null;
  }

  /** Bound the rates of the frame of a side over a part without a knot. */
  function ratesOver(
    side: IRelationSide,
    part: IAutoMovieMotionInterval,
  ): RateBound {
    if (side.bodies.every((body) => staging.bodies[body]!.fixed)) return STILL;
    return readSpanRates(source.spansOf!(side), part);
  }

  function isKnownSlipSide({ body, slides }: IRelationSide): boolean {
    if (slides) return false;
    if (body < 0 || staging.bodies[body]!.fixed) return true;
    if (!movingBodies) {
      movingBodies = new Set();
      for (const one of pieces)
        if (one.place && one.attitude && one.interval.start < interval.end && one.interval.end > interval.start)
          movingBodies.add(one.body);
    }
    return movingBodies.has(body);
  }

  function evaluate(
    second: number,
    wantMoves: boolean,
    side: AutoMovieCompilerSide = second < interval.end || interval.start === interval.end ? "right" : "left",
  ): {
    readonly contacts: readonly AutoMovieKinematicsMassMovement.IContact[];
    readonly instant: readonly AutoMovieKinematicsMassSupport.IContact[];
    readonly findings: readonly StagedFinding[];
  } {
    const placing: IBodyPlacing = placingAt(interval, second, false, side);
    const outward = (second === interval.start && side === "left") ||
      (second === interval.end && side === "right");
    const contacts: AutoMovieKinematicsMassMovement.IContact[] = [];
    const instant: AutoMovieKinematicsMassSupport.IContact[] = [];
    const findings: StagedFinding[] = [];
    const assumed: Set<number> = new Set();

    for (const entry of entries) {
      if (entry.kind === "findings") {
        findings.push(...entry.findings);
        continue;
      }
      if (entry.staticFindings.length > 0)
        findings.push(...entry.staticFindings);
      for (const body of entry.weighed) tellAssumed(body, assumed, findings);

      const {
        relation,
        sides,
        borne,
        order,
        limits,
        friction,
        slidingFriction,
        mostLimit,
        pullLimit,
        preparedLoad,
        loadMissingWarning,
        isSurfaces,
        isFrameJoint,
        openRotation,
        frames: relFrames,
        openLocalAxes,
        slidingLocalAxes,
        slipKnown,
      } = entry;
      const distanceTolerance: number = limits.distance;
      entry.movement ??= { ...source, tolerance: limits };
      const movement: IMovementSource = entry.movement;

      let placement: IMovingContact.IPlacement | undefined;
      const placed: readonly [ISitePlace, ISitePlace] | null = takeStaged(
        placeRelationSites(
          SERVICE,
          movement,
          interval,
          placing,
          second,
          relation,
          sides,
          borne,
          entry.sites,
          entry.solids,
          wantMoves && (entry.pivots || slidingLocalAxes.length > 0)
            ? (one) => { placement = one; }
            : undefined,
          entry.kept,
          findings,
        ),
        findings,
      );
      if (!placed) continue;
      const [bearer, other] = placed;
      if (!entry.touch && (!once || entries.length > 1) &&
        (bearer.solid || other.solid) && (!isFrameJoint || openRotation) &&
        bearer.site?.surface.type !== "patch" && other.site?.surface.type !== "patch") {
        prepare ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
        entry.touch = { select: prepare, once };
      }
      let found: ReturnType<typeof outlineContactArea> | null = null;
      let area: {
        readonly corners: readonly IAutoMovieVector3[];
        readonly habit: readonly IAutoMovieVector3[] | null;
        readonly normal: IAutoMovieVector3 | null;
      };
      if (isFrameJoint) {
        const jointSide: IRelationSide = sides[borne];
        const jointPoint: IAutoMovieVector3 =
          jointSide.at === jointSide.place
            ? other.at.position
            : AutoMovieGeometryRigidTransform.prepareCompose(other.at)(
                AutoMovieGeometryRigidTransform.prepareRelative(jointSide.place)(jointSide.at),
              ).position;
        if (!entry.sites[0] && !entry.sites[1]) {
          // Three noncollinear bilateral reactions span a force and
          // an independent couple. Unit arms condition this basis even
          // at coincident link origins, independently of the tolerance.
          area = { corners: expandPointCorners(jointPoint, 1), habit: null, normal: null };
        } else if (!openRotation) {
          const flat: ISitePlace | undefined = [bearer, other].find(
            ({ site }) => site?.surface.type === "patch",
          );
          if (flat?.site?.surface.type === "patch") {
            const toWorld = AutoMovieGeometryRigidTransform.preparePoint(flat.at);
            area = {
              corners: flat.site.surface.outline.map(({ x, z }) =>
                toWorld({ x, y: 0, z }),
              ),
              habit: null,
              normal: null,
            };
          } else {
            const lined: ISitePlace | undefined = [bearer, other].find(
              ({ site }) => site?.surface.type === "line",
            );
            if (lined?.site?.surface.type === "line") {
              const pts: readonly IAutoMovieVector3[] = lined.site.surface.points.map(
                AutoMovieGeometryRigidTransform.preparePoint(lined.at),
              );
              area = {
                corners: expandLineCorners(pts, lined.site.surface.radius),
                habit: null,
                normal: null,
              };
            } else {
              const offsetDist: number = Math.max(
                siteOffsetDistance(sides[0], entry.sites[0]),
                siteOffsetDistance(sides[1], entry.sites[1]),
              );
              area = {
                corners:
                  offsetDist > distanceTolerance
                    ? expandPointCorners(jointPoint, offsetDist)
                    : [jointPoint],
                habit: null,
                normal: null,
              };
            }
          }
        } else {
          const outlined = outlineContactArea(
            bearer,
            other,
            distanceTolerance,
            entry.touch,
            surfaces,
          );
          if (typeof outlined === "string") {
            const lined: ISitePlace | undefined = [bearer, other].find(
              ({ site }) => site?.surface.type === "line",
            );
            area = {
              corners:
                lined?.site?.surface.type === "line"
                  ? lined.site.surface.points.map(AutoMovieGeometryRigidTransform.preparePoint(lined.at))
                  : [jointPoint],
              habit: null,
              normal: null,
            };
          } else {
            area = { corners: outlined.corners, habit: null, normal: null };
          }
        }
      } else {
        found = outlineContactArea(
          bearer,
          other,
          distanceTolerance,
          entry.touch,
          surfaces,
        );
        area =
          typeof found === "string"
            ? {
                corners: [other.at.position],
                habit: null,
                normal: readNormal(bearer, other),
              }
            : found;
      }
      // By virtual work, a relation whose `hold` leaves translation axes `open` exerts zero
      // constraint force along any open axis:
      // - 1 open axis `u_open` with non-zero projection on `area.normal` (e.g. a prismatic
      //   guide rail `x, z` held, `y` open) -> bilateral lateral guide (`normal = u_open`,
      //   `force = 0`, `pull = Infinity`, `friction = Infinity`) enforcing `f · u_open === 0`
      //   while permitting bilateral reaction forces in the two held directions perpendicular
      //   to `u_open` without Coulomb sliding friction along the free axis.
      // - 2 open axes with non-zero projection on `area.normal` -> omit (a single normal row
      //   cannot zero two independent open directions).
      let guideNormal: IAutoMovieVector3 | null = null;
      let anchorRotation: IAutoMovieQuaternion | null = null;
      const getAnchorRotation = (): IAutoMovieQuaternion => {
        if (anchorRotation !== null) return anchorRotation;
        const baseSite: ISitePlace = borne === 0 ? other : bearer;
        anchorRotation =
          sides[0].at === sides[0].place
            ? baseSite.at.rotation
            : AutoMovieGeometryRigidTransform.prepareCompose(baseSite.at)(
                AutoMovieGeometryRigidTransform.prepareRelative(sides[0].place)(sides[0].at),
              ).rotation;
        return anchorRotation;
      };
      if (openLocalAxes.length > 0) {
        if (area.normal !== null) {
          const rotation: IAutoMovieQuaternion = getAnchorRotation();
          const openWorldAxes: readonly IAutoMovieVector3[] = openLocalAxes.map((axis) =>
            AutoMovieGeometryQuaternion.rotateVector(rotation, axis),
          );
          if (
            openWorldAxes.some(
              (axis) => Math.abs(AutoMovieGeometryVector3.dot(axis, area.normal!)) > OPEN_NORMAL_TOL,
            )
          ) {
            if (openWorldAxes.length === 1) guideNormal = openWorldAxes[0]!;
            else continue;
          }
        }
      }
      // A contact may slide only where its `hold` leaves at least one direction with a non-zero
      // tangential component free or time-varying, whether two frames or two surfaces meet. Two
      // surfaces that are held do not slip, so a round one rolls. A tangential drift of a held
      // contact is a miss of its statement that no round has repaired yet. It gives friction no
      // direction, and the contact keeps its whole cone.
      const maySlide: boolean =
        area.normal !== null &&
        slidingLocalAxes.some((axis) => {
          const worldAxis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(getAnchorRotation(), axis);
          const normalPart: number = AutoMovieGeometryVector3.dot(worldAxis, area.normal!);
          return (
            AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(worldAxis, area.normal!, -normalPart)) >
            OPEN_NORMAL_TOL
          );
        });
      const separated = typeof found === "string" && guideNormal === null &&
        other.site?.surface.type === "patch" && (bearer.solid?.shape.kind === "terrain" ||
          ((entry.isSurfaces || entry.pivots || maySlide) && bearer.site?.surface.type === "patch"));
      if (typeof found === "string")
        findings.push(
          ...refuseMass(
            SERVICE,
            "conflict",
            relation,
            "Two surfaces that lie on each other",
            `Relation ${relation} states a contact that its sides do not have: ${found} ${separated
              ? "The separated patches transmit no load at this instant."
              : "It is taken to press at the place of the borne side."}`,
            "Place the one side on the other, within its outline.",
          ).errors,
        );

      const load: IReadLoad | null = readPreparedLoad(
        preparedLoad,
        second,
        side,
      );
      if (loadMissingWarning !== null) findings.push(loadMissingWarning);

      let round: IContactRound | null = null;
      if (isSurfaces && area.normal !== null && area.corners.length < 3) {
        if (!entry.roundComputed) {
          const pair: IRollingPair | string | null = seePair(
            staging,
            relFrames[0],
            relFrames[1],
          );
          entry.round =
            pair && typeof pair !== "string"
              ? { pair, borne: pair.first === (borne === 0) }
              : null;
          entry.roundComputed = true;
        }
        round = entry.round;
      }
      const known: boolean =
        guideNormal === null && slips && lasts && area.normal !== null;
      const traceSlides: boolean =
        known &&
          slipKnown &&
          maySlide &&
          friction !== null &&
          friction < Infinity;
      let knots: readonly number[] = [];
      if (traceSlides || (known && round !== null)) {
        if (entry.knots === null) {
          entry.knots = listMovementKnots(
            staging,
            pieces,
            Int32Array.from(new Set([...sides[0].bodies, ...sides[1].bodies])),
            [],
            interval,
          );
          for (const knot of entry.knots) phaseKnots.add(knot);
        }
        knots = entry.knots;
      }

      let slides: readonly AutoMovieKinematicsMassMovement.ISlide[] = [];
      if (traceSlides && friction !== null) {
        let unknown = false;
        let unproved = false;
        const slipFriction: number = Math.min(
          friction,
          slidingFriction ?? friction,
        );
        if (round !== null) {
          if (!entry.roundSlidesComputed) {
            // A part is read before its bound, so the place at its begin is known by then.
            const begins = new Map<number, IAutoMovieRigidTransform>();
            const rollingSlip: ContactSlip = (stretch, at) => {
              const seen = seeRolling(props, round.pair, stretch, at);
              if (seen && at < stretch.end) begins.set(at, seen.at);
              return seen && AutoMovieGeometryVector3.scale(seen.slip, round.borne ? 1 : -1);
            };
            const bound = prepareRollingBend(
              source,
              interval,
              round.pair,
              round.borne ? order : [order[1], order[0]],
              ratesOver,
              limits.time,
            );
            const bend: SlipBend = (_, part) => {
              const at = begins.get(part.start);
              return at ? bound(part, at) : null;
            };
            entry.roundSlides = traceContactSlides(
              rollingSlip,
              knots,
              slipFriction,
              limits,
              () => { entry.roundUnknown = true; },
              bend,
              () => { entry.roundUnproved = true; },
            );
            entry.roundSlidesComputed = true;
          }
          slides = entry.roundSlides;
          unknown = entry.roundUnknown;
          unproved = entry.roundUnproved;
        } else {
          const pair: IPlacedPair | null = placePair(movement, order, placing, second);
          if (pair !== null) {
            const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(area.corners);
            const own: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalPoint(pair[0].at)(middle);
            const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(pair[0].at.rotation);
            const upright: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(back, area.normal!);
            const anchorKey: string = `${exactNumberKey(own.x)},${exactNumberKey(own.y)},${exactNumberKey(own.z)},${exactNumberKey(upright.x)},${exactNumberKey(upright.y)},${exactNumberKey(upright.z)}`;
            if (entry.anchor?.key === anchorKey) {
              slides = entry.anchor.slides;
              unknown = entry.anchor.unknown;
              unproved = entry.anchor.unproved;
            } else {
              const framesAt = (
                stretch: IAutoMovieMotionInterval,
                at: number,
                sample?: number,
              ): IPlacedPair | null => {
                // Only the fixed grid recurs across anchors. Keep its two frames,
                // releasing the full sweeps and all adaptive probes after use.
                let frames = sample === undefined
                  ? undefined
                  : entry.slipGrid[sample];
                if (frames === undefined) {
                  frames = placePair(movement, order, placingAt(stretch, at, true), at);
                  if (sample !== undefined) entry.slipGrid[sample] = frames;
                }
                return frames;
              };
              const bend: SlipBend = (stretch, part, sample) => {
                const first = ratesOver(order[0], part);
                const last = ratesOver(order[1], part);
                if (!first || !last) return null;
                if (first === "shorter" || last === "shorter") return Infinity;
                const frames = framesAt(stretch, part.start, sample);
                if (!frames) return null;
                const point: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(frames[0].at)(own);
                const arm: number = AutoMovieGeometryVector3.length(own);
                const length: number = part.end - part.start;
                return boundSlipBend(first, last, arm,
                  AutoMovieGeometryVector3.distance(point, frames[1].at.position) +
                    length * (first.place[1]! + arm * first.turn[1]! + last.place[1]!));
              };
              const slip: ContactSlip = (stretch, at, sample) => {
                const frames = framesAt(stretch, at, sample);
                if (!frames) return null;
                const [p0, p1] = frames;
                if (!p0.velocity || !p1.velocity) return null;
                const point: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(p0.at)(own);
                const under: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
                  p0.velocity.linear,
                  AutoMovieGeometryVector3.scale(
                    AutoMovieGeometryVector3.cross(
                      p0.velocity.angular,
                      AutoMovieGeometryVector3.subtract(point, p0.at.position),
                    ),
                    AutoMovieGeometryMath.radians(1),
                  ),
                );
                const over: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
                  p1.velocity.linear,
                  AutoMovieGeometryVector3.scale(
                    AutoMovieGeometryVector3.cross(
                      p1.velocity.angular,
                      AutoMovieGeometryVector3.subtract(point, p1.at.position),
                    ),
                    AutoMovieGeometryMath.radians(1),
                  ),
                );
                const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(p0.at.rotation, upright);
                const passed: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(over, under);
                return AutoMovieGeometryVector3.addScaled(passed, up, -AutoMovieGeometryVector3.dot(passed, up));
              };
              slides = traceContactSlides(
                slip,
                knots,
                slipFriction,
                limits,
                () => { unknown = true; },
                bend,
                () => { unproved = true; },
              );
              // Each direction curve can be as long as the whole grid.
              entry.anchor = { key: anchorKey, slides, unknown, unproved };
            }
          } else unknown = true;
        }
        if (unknown) findings.push({
          ...refuseMass(
            SERVICE, "missing", relation, "The slip of both surfaces",
            `The direction or duration of slip on relation ${relation} could not be read. Unresolved runs use friction at rest.`,
            "Give both movements and a time tolerance that separates the changes of direction.",
          ).errors[0]!,
          severity: "warning",
        });
        else if (unproved) findings.push({
          ...refuseMass(
            SERVICE, "undecided", relation, "A slip bounded between its readings",
            `The slip of relation ${relation} was read at single seconds, and a short slide between them is not ruled out. The contact keeps its friction at rest there.`,
            "Name frames that links carry, let a round side touch a plane or a ball touch a ball, or give the movement more time.",
          ).errors[0]!,
          severity: "warning",
        });
      }

      let passes: AutoMovieKinematicsMassMovement.IPass | undefined;
      if (known && round !== null) {
        if (!entry.roundPassComputed) {
          entry.roundPass = readContactPass(
            movement,
            interval,
            relation,
            round.borne,
            knots,
            () => { entry.passUndecided = true; },
          );
          entry.roundPassComputed = true;
        }
        passes = entry.roundPass;
        // Only a force of the axle counts the inertia of the wheel, and so the masses of its body.
        if (passes?.least) tellAssumed(round.pair.round.body, assumed, findings);
        if (entry.passUndecided)
          findings.push({
            ...refuseMass(
              SERVICE, "undecided", relation, "The force transmitted through a turning axle",
              `Relation ${relation} has no resolved axle direction or force curve over this phase. The contact retains only its friction limits.`,
              "Supply the wheel placements and separate the changes of axle motion in time.",
            ).errors[0]!,
            severity: "warning",
          });
      }

      let patches: IMovingContact["patches"];
      const moves: IAutoMovieResolvedPieces | null =
          lasts && (wantMoves || outward ||
            !(entry.followFindingFree ??= proveFollowFindingFree(movement, interval, order[0])))
          ? takeStaged(
              followContact(
                SERVICE,
                movement,
                interval,
                second,
                order,
                placed,
                area.corners,
                round,
                slides.length > 0 ? "sliding" : maySlide ? "relative" : entry.pivots ? "pinned" : "fixed",
                distanceTolerance,
                side,
                wantMoves && guideNormal === null
                  ? (pair) => {
                      patches = {
                        ...pair,
                        ...(placement && { placement }),
                        ...(separated && { separatedAtAnchor: true }),
                      };
                    }
                  : undefined,
              ),
              findings,
            )
          : null;

      // Without relative motion followContact may return no curves. Keep
      // a failed intersection out of static support and allow a later cut.
      if (wantMoves && separated && !patches)
        patches = {
          sites: placed,
          motions: [null, null],
          separatedAtAnchor: true,
          tolerance: distanceTolerance,
        };
      const full: IMovingContact =
        guideNormal !== null
          ? {
              at: {
                relation,
                corners: area.corners,
                habit: null,
                normal: guideNormal,
                friction: Infinity,
                most: mostLimit,
                pull: Infinity,
                share: null,
                force: 0,
              },
              moves,
            }
          : {
              at: {
                relation,
                corners: area.corners,
                habit: area.habit,
                normal: area.normal,
                friction,
                most: mostLimit,
                pull: pullLimit,
                share: load?.type === "share" ? load.value : null,
                force: load?.type === "force" ? load.value : null,
              },
              moves,
              ...(patches ? { patches } : {}),
              ...(wantMoves && load?.curve ? { load: load.curve } : {}),
              ...(slides.length > 0 ? { slides } : {}),
              ...(passes ? { passes } : {}),
            };
      if (wantMoves) contacts.push(full);
      // A full reader still needs the pair to find later intersections.
      // A partial instant result must never offer the lost face as support.
      else if (!separated) {
        // The anchored load was already sampled from this side. Only slip
        // and axle curves need conversion to instantaneous constraints.
        instant.push(slides.length || passes
          ? readContactAt(full, { begin: second, end: second, side }, 0)
          : full.at);
      }
    }

    return { contacts, instant, findings };
  }

  return {
    readAt: (second, side) => {
      const { contacts, findings } = evaluate(second === undefined ? interval.start : second, true, side);
      return answerWith(contacts, findings);
    },
    readInstant: (second, side) => {
      const { instant, findings } = evaluate(second, false, side);
      return answerWith(instant, findings);
    },
  };
}

/**
 * Dimensionless direction-cosine threshold testing whether an open translation axis
 * of a relation's `hold` has a non-zero component along a candidate contact normal.
 * Matches `supportAnchor.ts` (`1e-6`, invariant under length and rotation rescaling).
 */
const OPEN_NORMAL_TOL: number = 1e-6;

/** Rates of a frame that no body moves. The slip uses its place only through a reading. */
const STILL: IFrameRates = {
  place: new Float64Array(5),
  turn: Float64Array.of(1, 0, 0, 0, 0),
};

type IPlaced = AutoMovieKinematicsFrameReading.IPlaced;

function isOffSiteSurface(
  side: IRelationSide,
  site: IAutoMovieRigSite | null,
  tolerance: number,
): boolean {
  return siteOffsetDistance(side, site) > tolerance;
}

function siteOffsetDistance(
  side: IRelationSide,
  site: IAutoMovieRigSite | null,
): number {
  if (side.slides || site === null || side.at === side.place) return 0;
  if (site.surface.type === "patch")
    return Math.abs(AutoMovieGeometryRigidTransform.prepareLocalPoint(side.place)(side.at.position).y);
  if (site.surface.type === "point")
    return AutoMovieGeometryVector3.distance(side.place.position, side.at.position);
  return 0;
}

/** Expand a cylindrical line site of positive radius into non-collinear footprint corners. */
function expandLineCorners(
  points: readonly IAutoMovieVector3[],
  radius: number,
): readonly IAutoMovieVector3[] {
  if (points.length < 2 || radius <= 0) return points;
  const first: IAutoMovieVector3 = points[0]!;
  const last: IAutoMovieVector3 = points[points.length - 1]!;
  const span: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(last, first);
  const length: number = AutoMovieGeometryVector3.length(span);
  if (length <= 0) return expandPointCorners(first, radius);
  const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(span, 1 / length);
  const ref: IAutoMovieVector3 =
    Math.abs(axis.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const side: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(axis, ref));
  return [
    AutoMovieGeometryVector3.addScaled(first, side, radius),
    AutoMovieGeometryVector3.addScaled(first, side, -radius),
    AutoMovieGeometryVector3.addScaled(last, side, radius),
    AutoMovieGeometryVector3.addScaled(last, side, -radius),
  ];
}

/** Expand a firm off-surface point joint to three non-collinear corners of its offset radius. */
function expandPointCorners(
  centre: IAutoMovieVector3,
  radius: number,
): readonly IAutoMovieVector3[] {
  const height: number = (radius * Math.sqrt(3)) / 2;
  return [
    { x: centre.x + radius, y: centre.y, z: centre.z },
    { x: centre.x - radius * 0.5, y: centre.y, z: centre.z + height },
    { x: centre.x - radius * 0.5, y: centre.y, z: centre.z - height },
  ];
}

function exactNumberKey(value: number): string {
  return Object.is(value, -0) ? "-0" : String(value);
}

/** Direction from the side that bears to the other one, or `null` when neither names a site. */
function readNormal(bearer: ISitePlace, borne: ISitePlace): IAutoMovieVector3 | null {
  if (bearer.site) return AutoMovieGeometryRigidTransform.prepareDirection(bearer.at)(UP);
  return borne.site ? AutoMovieGeometryVector3.scale(AutoMovieGeometryRigidTransform.prepareDirection(borne.at)(UP), -1) : null;
}

function prepareLoad(
  {
    statement,
    moments,
  }: Pick<IAutoMovieResolvedStatement, "statement" | "moments">,
  seconds: Float64Array,
  interval: IAutoMovieMotionInterval,
): IPreparedLoad {
  if (statement.type !== "relation" || !statement.load) return { kind: "none" };
  const { load } = statement;
  const scalar = load.type === "share" ? load.share : load.normal;
  if (typeof scalar === "number")
    return { kind: "constant", type: load.type, value: scalar };
  const first: number = relationMomentStart(statement, moments, "load");
  const { start, end }: IAutoMovieMotionInterval = interval;
  const curve: IAutoMovieStagedCurve | null =
    AutoMovieKinematicsNumberWriting.write({
      scalar,
      interval: end > start ? interval : { start, end: start + 1 },
      seconds: scalar.keys.map((_, key) => seconds[moments[first + key]!]!),
    });
  if (!curve) return { kind: "missing" };
  return {
    kind: "curve",
    type: load.type,
    curve,
    changing: end > start && changesDuring(curve, interval),
  };
}

function readPreparedLoad(
  prepared: IPreparedLoad,
  second: number,
  side: AutoMovieCompilerSide,
): IReadLoad | null {
  if (prepared.kind === "none" || prepared.kind === "missing") return null;
  if (prepared.kind === "constant")
    return { type: prepared.type, value: prepared.value, curve: null };
  const read: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    prepared.curve,
    second,
    side,
    read,
  );
  return {
    type: prepared.type,
    value: read[0]!,
    curve: prepared.changing ? prepared.curve : null,
  };
}

/**
 * Prove conservatively that `followContact` on `bearer` cannot emit any error or warning finding
 * over `interval`, but for a way that stays undecided, which one instant does not use. When not
 * proved, instant mode falls back to running `followContact`.
 */
function proveFollowFindingFree(
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  bearer: IRelationSide,
): boolean {
  const { staging, pieces } = source;
  const visited: Set<number> = new Set();
  let cur: IRelationSide | null = bearer;
  while (cur !== null) {
    if (isDelayed(cur.frame)) return false;
    if (cur.bodies.length === 0) return true;
    if (cur.slides) return false;
    if (visited.has(cur.body)) return false;
    visited.add(cur.body);

    const own: IAutoMovieResolvedPieces | undefined = firstContactPieces(
      pieces,
      cur.body,
      interval,
    );
    if (own && (own.interval.start > interval.start || own.interval.end < interval.end)) return false;
    if (!own?.place || !own.attitude) return true;
    const holder = findHolderSide(staging, own);
    if (holder === "error") return false;

    const { rig } = staging.bodies[cur.body]!;
    let turns: boolean =
      changesDuring(own.attitude, interval) || Boolean(own.parted?.length);
    for (
      let above: number = cur.link;
      above >= 0;
      above = rig.links[above]!.parent
    ) {
      const { first, count } = rig.links[above]!;
      for (
        const curve of own.coordinates.slice(
          Math.max(first, 0),
          Math.max(first, 0) + count,
        )
      )
        turns ||= curve !== null && changesDuring(curve, interval);
    }
    const shifts: boolean = changesDuring(own.place, interval);
    if (!turns && !shifts) {
      cur = holder;
      continue;
    }
    if (!turns && holder === null) return true;
    // `moveContactBearer` will invoke `fitContactWay` on `cur`.
    return proveFixedBodyChainCovered(staging, pieces, interval, cur.body);
  }
  return true;
}

function proveFixedBodyChainCovered(
  staging: IMovementSource["staging"],
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  startBody: number,
): boolean {
  const seen: Set<number> = new Set();
  let body: number = startBody;
  while (body >= 0) {
    if (seen.has(body)) return false;
    seen.add(body);
    const own: IAutoMovieResolvedPieces | undefined = firstContactPieces(
      pieces,
      body,
      interval,
    );
    if (
      !own ||
      !own.place ||
      !own.attitude ||
      own.parted?.length ||
      own.interval.start > interval.start ||
      own.interval.end < interval.end
    )
      return false;
    if (own.holder < 0) return true;
    let ruled: boolean = false;
    let nextBody: number | null = null;
    for (const frame of staging.statements[own.holder]!.frames.slice(0, 2)) {
      const held: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
        staging,
        frame,
      );
      if (!held.success) return false;
      ruled ||= held.value.slides;
      if (held.value.slides || held.value.body === body) continue;
      nextBody = held.value.body;
      break;
    }
    if (nextBody !== null) {
      body = nextBody;
      continue;
    }
    if (ruled) return true;
    return false;
  }
  return true;
}

function isDelayed(frame: IAutoMovieResolvedFrame): boolean {
  if (frame.type !== "derived" || frame.rule.type === "held") return false;
  return frame.rule.type === "delayed" || frame.of.some(isDelayed);
}

function findHolderSide(
  staging: IMovementSource["staging"],
  { body, holder }: IAutoMovieResolvedPieces,
): IRelationSide | null | "error" {
  if (holder >= 0)
    for (const frame of staging.statements[holder]!.frames.slice(0, 2)) {
      const held: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
        staging,
        frame,
      );
      if (!held.success) return "error";
      if (
        !held.value.slides &&
        held.value.body !== body &&
        held.value.body >= 0
      )
        return held.value;
    }
  return null;
}

type IPlacedPair = readonly [IPlaced, IPlaced];

type IPreparedLoad =
  | { readonly kind: "none" }
  | { readonly kind: "missing" }
  | {
      readonly kind: "constant";
      readonly type: "share" | "force";
      readonly value: number;
    }
  | {
      readonly kind: "curve";
      readonly type: "share" | "force";
      readonly curve: IAutoMovieStagedCurve;
      readonly changing: boolean;
    };

interface IReadLoad {
  readonly type: "share" | "force";
  readonly value: number;
  readonly curve: IAutoMovieStagedCurve | null;
}

type IPhaseEntry =
  | {
      readonly kind: "findings";
      readonly findings: readonly StagedFinding[];
    }
  | {
      readonly kind: "relation";
      readonly relation: number;
      staticFindings: readonly StagedFinding[];
      kept?: ReadonlyMap<number, number>;
      sides: readonly [IRelationSide, IRelationSide];
      readonly sites: readonly [IAutoMovieRigSite | null, IAutoMovieRigSite | null];
      readonly solids: readonly (IAutoMovieRigSolid | undefined)[];
      touch?: IPreparedTouch;
      readonly borne: 0 | 1;
      order: readonly [IRelationSide, IRelationSide];
      readonly limits: IAutoMovieTolerance;
      movement?: IMovementSource;
      readonly friction: number | null;
      readonly slidingFriction: number | null;
      readonly mostLimit: number | null;
      readonly pullLimit: number | null;
      readonly preparedLoad: IPreparedLoad;
      readonly loadMissingWarning: StagedFinding | null;
      readonly isSurfaces: boolean;
      readonly isFrameJoint: boolean;
      readonly openRotation: boolean;
      readonly pivots: boolean;
      readonly anchored: readonly ("x" | "z")[];
      readonly frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
      /** Bodies that its frames weigh. Empty where the caller weighs and tells. */
      weighed: readonly number[];
      readonly openLocalAxes: readonly IAutoMovieVector3[];
      readonly slidingLocalAxes: readonly IAutoMovieVector3[];
      roundComputed: boolean;
      round: IContactRound | null;
      knots: readonly number[] | null;
      readonly slipKnown: boolean;
      followFindingFree?: boolean;
      readonly slipGrid: (IPlacedPair | null)[];
      roundUnknown: boolean;
      roundUnproved: boolean;
      anchor: {
        readonly unknown: boolean;
        readonly unproved: boolean;
        readonly key: string;
        readonly slides: readonly AutoMovieKinematicsMassMovement.ISlide[];
      } | null;
      roundSlidesComputed: boolean;
      roundSlides: readonly AutoMovieKinematicsMassMovement.ISlide[];
      roundPassComputed: boolean;
      passUndecided?: boolean;
      roundPass: AutoMovieKinematicsMassMovement.IPass | undefined;
    };
