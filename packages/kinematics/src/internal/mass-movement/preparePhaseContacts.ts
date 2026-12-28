import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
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
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { prepareNamed } from "../rig-asking/prepareNamed";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { takeStaged } from "../staged-answers/takeStaged";
import { pairFriction } from "../staging-reading/pairFriction";
import { relationMomentStart } from "../staging-reading/relationMomentStart";
import type { IRollingPair } from "../surface-rolling/IRollingPair";
import { seePair } from "../surface-rolling/seePair";
import type { ContactSlip } from "./ContactSlip";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IContactRound } from "./IContactRound";
import type { IMovementSource } from "./IMovementSource";
import type { IMovingContact } from "./IMovingContact";
import type { IPhaseContactReader } from "./IPhaseContactReader";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import { changesDuring } from "./changesDuring";
import { collectPhaseLinks } from "./collectPhaseLinks";
import { findBodyPieces } from "./findBodyPieces";
import { followContact } from "./followContact";
import { listCarriers } from "./listCarriers";
import { listMovementKnots } from "./listMovementKnots";
import { outlineContactArea } from "./outlineContactArea";
import { placeRelationSide } from "./placeRelationSide";
import { placeRelationSites } from "./placeRelationSites";
import { preparePhasePlacing } from "./preparePhasePlacing";
import { readContactAt } from "./readContactAt";
import { readContactPass } from "./readContactPass";
import { readContactSliding } from "./readContactSliding";
import { refuseMass } from "./refuseMass";
import { seeRolling } from "./seeRolling";
import { takeRelationSide } from "./takeRelationSide";
import { traceContactSlides } from "./traceContactSlides";

const SERVICE: string = "AutoMovieKinematicsContactReading.read";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * Prepare phase topology, knots, and shared per-`(body, second, side)` kinematics once for an
 * immutable `(phase, bodies)` group.
 *
 * Dynamic slip semantics remain exact at every queried `second`: `slides` are never frozen across
 * the phase when the contact anchor `(own, upright)` on the bearer changes, while repeated slip
 * probes on the phase knot grid share body tree sweeps and side placements across contacts and
 * outer samples.
 */
export function preparePhaseContacts(
  props: Omit<AutoMovieKinematicsContactReading.IProps, "second">,
): IPhaseContactReader {
  const { staging, schedule, pieces, bodies, phase, slips = true } = props;
  let prepare: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections> | undefined;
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
    const a: IRelationSide | null = takeStaged(
      takeRelationSide(staging, frames[0]!),
      staticFindings,
    );
    const b: IRelationSide | null = takeStaged(
      takeRelationSide(staging, frames[1]!),
      staticFindings,
    );
    if (!a || !b) {
      if (staticFindings.length > 0)
        entries.push({ kind: "findings", findings: staticFindings });
      continue;
    }
    const sides: readonly [IRelationSide, IRelationSide] = [a, b];
    const first: boolean = a.bodies.some((body) => bodySet.has(body));
    const last: boolean = b.bodies.some((body) => bodySet.has(body));
    if (first === last) {
      if (staticFindings.length > 0)
        entries.push({ kind: "findings", findings: staticFindings });
      continue;
    }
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

    const slipKnown: boolean =
      slips && lasts && isKnownSlipSide(order[0]) && isKnownSlipSide(order[1]);
    const followFindingFree: boolean = proveFollowFindingFree(
      props,
      interval,
      order[0],
    );
    const hold = statement.hold ?? siteA?.holds ?? siteB?.holds ?? {};
    const translationAxes: readonly (readonly ["x" | "y" | "z", Vector])[] = [
      ["x", { x: 1, y: 0, z: 0 }],
      ["y", { x: 0, y: 1, z: 0 }],
      ["z", { x: 0, y: 0, z: 1 }],
    ];
    const openLocalAxes: readonly Vector[] = translationAxes
      .filter(([name]) => hold[name]?.type === "open")
      .map(([, axis]) => axis);
    const slidingLocalAxes: readonly Vector[] = translationAxes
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

    const distanceTolerance: number =
      statement.tolerance?.distance ?? tolerance.distance;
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
      distanceTolerance,
      friction,
      slidingFriction,
      mostLimit,
      pullLimit,
      preparedLoad,
      loadMissingWarning,
      isSurfaces: statement.meet === "surfaces",
      isFrameJoint,
      openRotation,
      frames: [frames[0]!, frames[1]!],
      openLocalAxes,
      slidingLocalAxes,
      roundComputed: false,
      round: null,
      knots: null,
      slipKnown,
      followFindingFree,
      anchor: null,
      slipGrid: [],
      roundUnknown: false,
      roundSlidesComputed: false,
      roundSlides: [],
      roundPassComputed: false,
      roundPass: undefined,
    });
  }

  const phaseLinks: ReadonlyMap<number, Int32Array | null> | undefined =
    collectPhaseLinks(staging, pieces, interval, relationSides);
  const phaseKnots: Set<number> = new Set([interval.start, interval.end]);
  const placingAt = preparePhasePlacing(
    SERVICE,
    staging,
    pieces,
    slips && lasts,
    phaseLinks,
    phaseKnots,
  );

  let carriers: ReturnType<typeof listCarriers> | undefined;
  let resting: Map<number, Float64Array> | undefined;
  /** Neither of both changes over the seconds of the phase. */
  const source: IMovementSource = {
    staging, schedule, pieces, phase,
    carriers: () => (carriers ??= listCarriers(props)),
    resting: (statement) => {
      if (!resting) {
        resting = new Map();
        for (
          const one of
          AutoMovieKinematicsContactPlacing.place({ staging, schedule, pieces }).value
        )
          if (!resting.has(one.statement))
            resting.set(one.statement, one.values);
      }
      return resting.get(statement);
    },
  };

  function placePair(
    order: readonly [IRelationSide, IRelationSide],
    { now }: IBodyPlacing,
    at: number,
  ): IPlacedPair | null {
    const bearer = placeRelationSide(SERVICE, source, order[0].frame, now, at);
    if (!bearer.success) return null;
    const other = placeRelationSide(SERVICE, source, order[1].frame, now, at);
    return other.success ? [bearer.value, other.value] : null;
  }

  function isKnownSlipSide({ body, slides }: IRelationSide): boolean {
    if (slides) return false;
    const own: IAutoMovieResolvedPieces | undefined =
      body < 0 ? undefined : findBodyPieces(pieces, body, interval);
    return body < 0 || (own ? own.place !== null : staging.bodies[body]!.fixed);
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
    const contacts: AutoMovieKinematicsMassMovement.IContact[] = [];
    const instant: AutoMovieKinematicsMassSupport.IContact[] = [];
    const findings: StagedFinding[] = [];

    for (const entry of entries) {
      if (entry.kind === "findings") {
        findings.push(...entry.findings);
        continue;
      }
      if (entry.staticFindings.length > 0)
        findings.push(...entry.staticFindings);

      const {
        relation,
        sides,
        borne,
        order,
        distanceTolerance,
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
        followFindingFree,
      } = entry;

      const placed: readonly [ISitePlace, ISitePlace] | null = takeStaged(
        placeRelationSites(
          SERVICE,
          source,
          interval,
          placing,
          second,
          relation,
          sides,
          borne,
          entry.sites,
          entry.solids,
        ),
        findings,
      );
      if (!placed) continue;
      const [bearer, other] = placed;
      let found: ReturnType<typeof outlineContactArea> | null = null;
      let area: {
        readonly corners: readonly Vector[];
        readonly habit: readonly Vector[] | null;
        readonly normal: Vector | null;
      };
      if (isFrameJoint) {
        const jointSide: IRelationSide = sides[borne];
        const jointPoint: Vector =
          jointSide.at === jointSide.place
            ? other.at.position
            : Rigid.prepareCompose(other.at)(
                Rigid.prepareRelative(jointSide.place)(jointSide.at),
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
            const toWorld = Rigid.preparePoint(flat.at);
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
              const pts: readonly Vector[] = lined.site.surface.points.map(
                Rigid.preparePoint(lined.at),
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
          if (bearer.solid || other.solid)
            prepare ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
          const outlined = outlineContactArea(
            bearer,
            other,
            distanceTolerance,
            prepare,
          );
          if (typeof outlined === "string") {
            const lined: ISitePlace | undefined = [bearer, other].find(
              ({ site }) => site?.surface.type === "line",
            );
            area = {
              corners:
                lined?.site?.surface.type === "line"
                  ? lined.site.surface.points.map(Rigid.preparePoint(lined.at))
                  : [jointPoint],
              habit: null,
              normal: null,
            };
          } else {
            area = { corners: outlined.corners, habit: null, normal: null };
          }
        }
      } else {
        if (bearer.solid || other.solid)
          prepare ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
        found = outlineContactArea(
          bearer,
          other,
          distanceTolerance,
          prepare,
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
      // - 3 open axes -> no translation constraint at all -> omit.
      // - 1 open axis `u_open` with non-zero projection on `area.normal` (e.g. a prismatic
      //   guide rail `x, z` held, `y` open) -> bilateral lateral guide (`normal = u_open`,
      //   `force = 0`, `pull = Infinity`, `friction = Infinity`) enforcing `f · u_open === 0`
      //   while permitting bilateral reaction forces in the two held directions perpendicular
      //   to `u_open` without Coulomb sliding friction along the free axis.
      // - 2 open axes with non-zero projection on `area.normal` -> omit (a single normal row
      //   cannot zero two independent open directions).
      let guideNormal: Vector | null = null;
      let anchorRotation: IAutoMovieQuaternion | null = null;
      const getAnchorRotation = (): IAutoMovieQuaternion => {
        if (anchorRotation !== null) return anchorRotation;
        const baseSite: ISitePlace = borne === 0 ? other : bearer;
        anchorRotation =
          sides[0].at === sides[0].place
            ? baseSite.at.rotation
            : Rigid.prepareCompose(baseSite.at)(
                Rigid.prepareRelative(sides[0].place)(sides[0].at),
              ).rotation;
        return anchorRotation;
      };
      if (openLocalAxes.length > 0) {
        if (openLocalAxes.length === 3) continue;
        if (area.normal !== null) {
          const rotation: IAutoMovieQuaternion = getAnchorRotation();
          const openWorldAxes: readonly Vector[] = openLocalAxes.map((axis) =>
            Q.rotateVector(rotation, axis),
          );
          if (
            openWorldAxes.some(
              (axis) => Math.abs(V.dot(axis, area.normal!)) > OPEN_NORMAL_TOL,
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
          const worldAxis: Vector = Q.rotateVector(getAnchorRotation(), axis);
          const normalPart: number = V.dot(worldAxis, area.normal!);
          return (
            V.length(V.addScaled(worldAxis, area.normal!, -normalPart)) >
            OPEN_NORMAL_TOL
          );
        });
      if (typeof found === "string")
        findings.push(
          ...refuseMass(
            SERVICE,
            "conflict",
            relation,
            "Two surfaces that lie on each other",
            `Relation ${relation} states a contact that its sides do not have: ${found} It is taken to press at the place of the borne side.`,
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
        const slipFriction: number = Math.min(
          friction,
          slidingFriction ?? friction,
        );
        if (round !== null) {
          if (!entry.roundSlidesComputed) {
            const rollingSlip: ContactSlip = (stretch, at) => {
              const seen = seeRolling(props, round.pair, stretch, at);
              return seen && V.scale(seen.slip, round.borne ? 1 : -1);
            };
            entry.roundSlides = traceContactSlides(
              rollingSlip,
              knots,
              slipFriction,
              tolerance,
              () => { entry.roundUnknown = true; },
            );
            entry.roundSlidesComputed = true;
          }
          slides = entry.roundSlides;
          unknown = entry.roundUnknown;
        } else {
          const pair: IPlacedPair | null = placePair(order, placing, second);
          if (pair !== null) {
            const middle: Vector = V.mean(area.corners);
            const own: Vector = Rigid.prepareLocalPoint(pair[0].at)(middle);
            const back: IAutoMovieQuaternion = Q.inverse(pair[0].at.rotation);
            const upright: Vector = Q.rotateVector(back, area.normal!);
            const anchorKey: string = `${exactNumberKey(own.x)},${exactNumberKey(own.y)},${exactNumberKey(own.z)},${exactNumberKey(upright.x)},${exactNumberKey(upright.y)},${exactNumberKey(upright.z)}`;
            if (entry.anchor?.key === anchorKey) {
              slides = entry.anchor.slides;
              unknown = entry.anchor.unknown;
            } else {
              const slip: ContactSlip = (stretch, at, sample) => {
                // Only the fixed grid recurs across anchors. Keep its two frames,
                // releasing the full sweeps and all adaptive probes after use.
                let frames = sample === undefined
                  ? undefined
                  : entry.slipGrid[sample];
                if (frames === undefined) {
                  frames = placePair(order, placingAt(stretch, at, true), at);
                  if (sample !== undefined) entry.slipGrid[sample] = frames;
                }
                if (!frames) return null;
                const [p0, p1] = frames;
                if (!p0.velocity || !p1.velocity) return null;
                const point: Vector = Rigid.preparePoint(p0.at)(own);
                const under: Vector = V.add(
                  p0.velocity.linear,
                  V.scale(
                    V.cross(
                      p0.velocity.angular,
                      V.subtract(point, p0.at.position),
                    ),
                    AutoMovieGeometryMath.radians(1),
                  ),
                );
                const over: Vector = V.add(
                  p1.velocity.linear,
                  V.scale(
                    V.cross(
                      p1.velocity.angular,
                      V.subtract(point, p1.at.position),
                    ),
                    AutoMovieGeometryMath.radians(1),
                  ),
                );
                const up: Vector = Q.rotateVector(p0.at.rotation, upright);
                const passed: Vector = V.subtract(over, under);
                return V.addScaled(passed, up, -V.dot(passed, up));
              };
              slides =
                traceContactSlides(slip, knots, slipFriction, tolerance, () => { unknown = true; });
              // Each direction curve can be as long as the whole grid.
              entry.anchor = { key: anchorKey, slides, unknown };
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
      }

      let passes: AutoMovieKinematicsMassMovement.IPass | undefined;
      if (known && round !== null) {
        if (!entry.roundPassComputed) {
          entry.roundPass = readContactPass(
            source,
            interval,
            relation,
            round.borne,
            knots,
          );
          entry.roundPassComputed = true;
        }
        passes = entry.roundPass;
      }

      let patches: IMovingContact["patches"];
      const moves: IAutoMovieResolvedPieces | null =
        wantMoves || !followFindingFree
          ? takeStaged(
              followContact(
                SERVICE,
                source,
                interval,
                second,
                order,
                placed,
                area.corners,
                lasts ? round : null,
                slides.length > 0,
                wantMoves && guideNormal === null
                  ? (pair) => {
                      patches = pair;
                    }
                  : undefined,
              ),
              findings,
            )
          : null;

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
              ...(load?.curve ? { load: load.curve } : {}),
              ...(slides.length > 0 ? { slides } : {}),
              ...(passes ? { passes } : {}),
            };
      if (wantMoves) contacts.push(full);
      else instant.push(readContactAt(full, { begin: second, end: second, side }, 0));
    }

    return { contacts, instant, findings };
  }

  return {
    readAt: (second, side) => {
      const { contacts, findings } = evaluate(second, true, side);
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
    return Math.abs(Rigid.prepareLocalPoint(side.place)(side.at.position).y);
  if (site.surface.type === "point")
    return V.distance(side.place.position, side.at.position);
  return 0;
}

/** Expand a cylindrical line site of positive radius into non-collinear footprint corners. */
function expandLineCorners(
  points: readonly Vector[],
  radius: number,
): readonly Vector[] {
  if (points.length < 2 || radius <= 0) return points;
  const first: Vector = points[0]!;
  const last: Vector = points[points.length - 1]!;
  const span: Vector = V.subtract(last, first);
  const length: number = V.length(span);
  if (length <= 0) return expandPointCorners(first, radius);
  const axis: Vector = V.scale(span, 1 / length);
  const ref: Vector =
    Math.abs(axis.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const side: Vector = V.normalize(V.cross(axis, ref));
  return [
    V.addScaled(first, side, radius),
    V.addScaled(first, side, -radius),
    V.addScaled(last, side, radius),
    V.addScaled(last, side, -radius),
  ];
}

/** Expand a firm off-surface point joint to three non-collinear corners of its offset radius. */
function expandPointCorners(
  centre: Vector,
  radius: number,
): readonly Vector[] {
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
function readNormal(bearer: ISitePlace, borne: ISitePlace): Vector | null {
  if (bearer.site) return Rigid.prepareDirection(bearer.at)(UP);
  return borne.site ? V.scale(Rigid.prepareDirection(borne.at)(UP), -1) : null;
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
  Cubic.readStagedCurve(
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

    const own: IAutoMovieResolvedPieces | undefined = findBodyPieces(
      pieces,
      cur.body,
      interval,
    );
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
    const own: IAutoMovieResolvedPieces | undefined = findBodyPieces(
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
      readonly staticFindings: readonly StagedFinding[];
      readonly sides: readonly [IRelationSide, IRelationSide];
      readonly sites: readonly [IAutoMovieRigSite | null, IAutoMovieRigSite | null];
      readonly solids: readonly (IAutoMovieRigSolid | undefined)[];
      readonly borne: 0 | 1;
      readonly order: readonly [IRelationSide, IRelationSide];
      readonly distanceTolerance: number;
      readonly friction: number | null;
      readonly slidingFriction: number | null;
      readonly mostLimit: number | null;
      readonly pullLimit: number | null;
      readonly preparedLoad: IPreparedLoad;
      readonly loadMissingWarning: StagedFinding | null;
      readonly isSurfaces: boolean;
      readonly isFrameJoint: boolean;
      readonly openRotation: boolean;
      readonly frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
      readonly openLocalAxes: readonly Vector[];
      readonly slidingLocalAxes: readonly Vector[];
      roundComputed: boolean;
      round: IContactRound | null;
      knots: readonly number[] | null;
      readonly slipKnown: boolean;
      readonly followFindingFree: boolean;
      readonly slipGrid: (IPlacedPair | null)[];
      roundUnknown: boolean;
      anchor: {
        readonly unknown: boolean;
        readonly key: string;
        readonly slides: readonly AutoMovieKinematicsMassMovement.ISlide[];
      } | null;
      roundSlidesComputed: boolean;
      roundSlides: readonly AutoMovieKinematicsMassMovement.ISlide[];
      roundPassComputed: boolean;
      roundPass: AutoMovieKinematicsMassMovement.IPass | undefined;
    };
