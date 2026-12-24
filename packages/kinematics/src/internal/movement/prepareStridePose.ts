import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryKinematicsOperations as Kinematics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEntity,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IEntityClock } from "./IEntityClock";
import type { IPreparedStridePose } from "./IPreparedStridePose";
import type { IStrideClock } from "./IStrideClock";
import { prepareLeggedAttention } from "./prepareLeggedAttention";
import { prepareStrideFigures } from "./prepareStrideFigures";
import { prepareStrideLimb } from "./prepareStrideLimb";
import { prepareStrideLoad } from "./prepareStrideLoad";
import { sampleRoute } from "./sampleRoute";

type Result = IAutoMovieResult<
  IPreparedStridePose,
  IAutoMovieCompilerFinding,
  null
>;

interface IPreparedKey {
  readonly time: number;
  readonly drop: number;
  readonly links: Readonly<Partial<Record<string, IAutoMovieQuaternion>>>;
  readonly clinicalAngles: Readonly<Partial<Record<string, readonly number[]>>>;
  readonly travels: Readonly<Partial<Record<string, number>>>;
  readonly bodyOffset: IAutoMovieEntity.IPosed["links"][string]["position"];
  readonly bodyRotation: IAutoMovieQuaternion;
}

const MAX_KEY_SUBDIVISION: number = 1 / 240;

/**
 * Prepare stride root-drop and limb-joint curves across decisive stride keys
 * with adaptive refinement during preparation. Returns structured findings on
 * infeasibility and performs zero IK solves or fixed-point iterations at read
 * time.
 */
export function prepareStridePose(
  source: Extract<IEntityClock["source"], { type: "legged" }>,
  clock: IStrideClock,
  rig: IAutoMovieEntity.IPrepared,
  withers: number,
  dimensions: NonNullable<IEntityClock.IInputs["dimensions"]>,
  readPerformance?: Parameters<typeof prepareLeggedAttention>[5],
): Result {
  const fail = (
    kind: string,
    value: string | number,
    reason: string,
    where: string = "stride",
  ) =>
    motionFailure(
      "motion.stride",
      kind,
      value,
      "a reachable quadruped stride over all footfalls",
      reason,
      [where],
    );

  if (
    withers <= 0 ||
    source.ground?.type !== "plane" ||
    clock.gait.elevation ||
    clock.gait.bob ||
    (source.neck && clock.gait.nod.range)
  )
    return fail(
      "service",
      source.type,
      "Unsupported quadruped ground or vertical oscillation law.",
    );

  const floor: number = source.ground.height;
  const rest = rig.pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    links: {},
    travels: {},
  });
  const figures = source.figures?.length
    ? prepareStrideFigures(source, clock, rig, withers, rest)
    : undefined;
  const load =
    source.pull || source.lameness
      ? prepareStrideLoad(source, clock, rig, rest, withers, dimensions)
      : undefined;
  if (figures === null || load === null)
    return fail(
      "service",
      source.type,
      "Unable to bind stride figure or carried load law.",
    );

  const limbs: NonNullable<ReturnType<typeof prepareStrideLimb>>[] = [];
  const effectorIds: string[] = [];
  const writers = new Set<string>();
  if (
    clock.contacts &&
    (source.lameness ||
      source.breath?.coupled ||
      clock.strides.some((stride) => {
        const gait = source.table.gaits[stride.gait]!;
        return gait.elevation || gait.bob || (source.neck && gait.nod.range);
      }))
  )
    return fail(
      "service",
      source.type,
      "Variable-gait contacts cannot be combined with lameness or bobbing.",
    );

  const steady =
    !clock.contacts &&
    clock.route.legs.every(
      ({ curvature, profile }) =>
        !curvature &&
        profile.type === "profile" &&
        !profile.ramp &&
        !profile.brake,
    );
  if (!steady && source.figures?.length)
    return fail(
      "service",
      source.type,
      "Stride figures require a steady straight course.",
    );

  const speed = steady
    ? sampleRoute(clock.route, clock.start).speed
    : undefined;
  for (const [i, limb] of source.table.limbs.entries()) {
    const effector = rig.entity.effectors.find(
      (row) => row.id === limb.effector,
    );
    if (!effector || effector.chain.some((id) => writers.has(id)))
      return fail(
        "reference",
        limb.effector,
        "Missing or conflicting stride limb effector.",
      );
    for (const id of effector.chain) writers.add(id);
    const changes = clock.contacts?.[i]?.map((contact, n) => {
      const stride =
        clock.strides[Math.max(0, Math.min(n - 1, clock.strides.length - 1))]!;
      const gait = source.table.gaits[stride.gait]!;
      return {
        ...contact,
        height: gait.lift[limb.pair]! * withers,
        fold: gait.fold[limb.pair]!,
      };
    });
    if (
      changes?.some(
        (row, j) =>
          row.height < 0 ||
          row.fold < 0 ||
          (j > 0 && changes[j - 1]!.start + changes[j - 1]!.duration >= row.start),
      )
    )
      return fail(
        "timing",
        limb.effector,
        "Overlapping or negative stride contact windows.",
      );
    const read = prepareStrideLimb(
      rig,
      rest,
      effector,
      clock,
      clock.strides[0]!.footfalls[i]!,
      speed,
      clock.gait.lift[limb.pair]! * withers,
      clock.gait.fold[limb.pair]!,
      source.table.follow[limb.pair]!,
      figures?.foot,
      changes,
    );
    if (!read)
      return fail(
        "service",
        limb.effector,
        "Unable to prepare clinical stride limb solver.",
      );
    limbs.push(read);
    effectorIds.push(effector.id);
  }

  const parents = new Map(
    rig.entity.rig.bones.map((bone) => [bone.bone, bone.parent]),
  );
  for (const link of writers) {
    const parent = parents.get(link);
    if (parent) writers.add(parent);
  }
  const attention = prepareLeggedAttention(
    rig,
    source.attention ?? [],
    clock.companion?.start ?? clock.start,
    clock.end,
    writers,
    readPerformance,
  );

  const canonicalCycle: boolean = steady &&
    !load &&
    !figures &&
    clock.period > 0;
  const stanceFolds = new Map<string, { time: number; angle: number }[]>();
  function normalizeBoundary(t: number): number {
    if (!canonicalCycle) return t;
    const elapsed = t - clock.start;
    const wrapped = ((elapsed % clock.period) + clock.period) % clock.period;
    return clock.start + (clock.period - wrapped <= 1e-9 ? 0 : wrapped);
  }
  function recordStanceFolds(
    t: number,
    clinicalAngles: Readonly<Partial<Record<string, readonly number[]>>>,
  ): void {
    const keyTime = normalizeBoundary(t);
    for (let idx = 0; idx < limbs.length; ++idx) {
      const foldLink = limbs[idx]!.foldLink;
      if (!foldLink) continue;
      const vals = clinicalAngles[foldLink];
      if (!vals || vals.length === 0) continue;
      const id = effectorIds[idx]!;
      let list = stanceFolds.get(id);
      if (!list) {
        list = [];
        stanceFolds.set(id, list);
      }
      const existing = list.find((row) => Math.abs(row.time - keyTime) <= 1e-7);
      if (existing) existing.angle = vals[0]!;
      else list.push({ time: keyTime, angle: vals[0]! });
    }
  }
  const stanceFoldReaders = effectorIds.map(
    (id) => (boundaryTime: number): number | undefined => {
      const list = stanceFolds.get(id);
      if (!list || list.length === 0) return undefined;
      const keyTime = normalizeBoundary(boundaryTime);
      let best: number | undefined;
      let bestGap = 1e-6;
      for (const row of list) {
        const gap = Math.abs(row.time - keyTime);
        if (gap < bestGap) {
          bestGap = gap;
          best = row.angle;
        }
      }
      return best;
    },
  );

  // Solve one decisive instant during preparation; returns refusal finding on
  // infeasibility without throwing RangeError.
  function solveAt(
    t: number,
    warmAngles?: Readonly<Partial<Record<string, readonly number[]>>>,
    useStanceFolds: boolean = true,
  ): IAutoMovieResult<
    { readonly key: IPreparedKey; readonly fitted: Pose },
    IAutoMovieCompilerFinding,
    null
  > {
    const frame = sampleRoute(clock.route, t).frame;
    frame.position.y = floor;
    const base: Pose = { root: frame, links: {}, travels: {} };
    const body = load ? load(t, base) : base;
    const changed = body.root !== frame;
    const toBody = changed
      ? Rigid.preparePoint(Rigid.prepareRelative(body.root)(frame))
      : undefined;
    const up = changed
      ? Rigid.prepareLocalDirection(body.root)({ x: 0, y: 1, z: 0 })
      : undefined;
    const local = steady ? undefined : Rigid.prepareLocalPoint(frame);
    const targets = limbs.map((read, idx) =>
      read(
        t,
        toBody,
        up,
        local,
        warmAngles,
        useStanceFolds ? stanceFoldReaders[idx] : undefined,
      ),
    );
    let drop: number = 0;
    let upperDrop: number = Infinity;
    for (let idx = 0; idx < targets.length; ++idx) {
      const target = targets[idx];
      if (!target)
        return fail(
          "reach",
          t,
          `A stance for ${effectorIds[idx]} lies beyond the limb reach at ${t} s.`,
          effectorIds[idx]!,
        );
      drop = Math.max(drop, target.sink);
      upperDrop = Math.min(upperDrop, target.maxDrop);
    }

    const links: Record<string, IAutoMovieQuaternion> = Object.assign(
      Object.create(null),
      body.links,
    );
    const maxRounds: number = 1 - Math.log2(Number.EPSILON);
    let lastError: string = `No shared body height reaches every contact at ${t} s.`;
    let lastEffector: string = "stride";

    for (let round = 0; round < maxRounds; ++round) {
      let correction: number = 0;
      let failed = false;
      const clinicalAngles: Record<string, readonly number[]> = Object.create(
        null,
      );
      for (const target of targets) {
        const applied = target!.apply(drop, links, clinicalAngles);
        if (!applied.ok) {
          failed = true;
          lastError = applied.reason;
          lastEffector = target!.id;
          break;
        }
        correction = Math.max(correction, applied.correction);
      }
      if (!failed && correction === 0) {
        const position = body.root.position;
        const root = {
          ...body.root,
          position: { ...position, y: position.y - drop },
        };
        const fitted: Pose = {
          root,
          links: { ...links },
          travels: body.travels,
        };
        const bodyRel = Rigid.prepareRelative(frame)(body.root);
        const key: IPreparedKey = {
          time: t,
          drop,
          links: { ...fitted.links },
          clinicalAngles: { ...clinicalAngles },
          travels: { ...fitted.travels },
          bodyOffset: bodyRel.position,
          bodyRotation: bodyRel.rotation,
        };
        return { success: true, value: { key, fitted } };
      }
      if (failed) {
        // Bounded binary recovery when tangent step overshoots: test midpoint
        // between current drop and upperDrop to see if a deeper drop opens ROM.
        if (drop < upperDrop && upperDrop - drop > Film.FILM_REFINEMENT) {
          const probeDrop = drop + 0.5 * (upperDrop - drop);
          const probeLinks: Record<string, IAutoMovieQuaternion> = Object.assign(
            Object.create(null),
            body.links,
          );
          let probeOk = true;
          for (const target of targets) {
            const res = target!.apply(probeDrop, probeLinks);
            if (!res.ok || res.correction > 0) {
              probeOk = false;
              break;
            }
          }
          if (probeOk) {
            // Bisect for the smallest feasible drop in [drop, probeDrop].
            let lo = drop;
            let hi = probeDrop;
            while (hi - lo > Film.FILM_REFINEMENT) {
              const mid = 0.5 * (lo + hi);
              const midLinks: Record<string, IAutoMovieQuaternion> =
                Object.assign(Object.create(null), body.links);
              let midOk = true;
              for (const target of targets) {
                const res = target!.apply(mid, midLinks);
                if (!res.ok || res.correction > 0) {
                  midOk = false;
                  break;
                }
              }
              if (midOk) hi = mid;
              else lo = mid;
            }
            drop = hi;
            continue;
          }
        }
        return fail("reach", t, lastError, lastEffector);
      }
      if (drop + correction === drop) break;
      drop += correction;
    }
    return fail("reach", t, lastError, lastEffector);
  }

  // Steady straight gait without loads/figures is strictly periodic with period
  // `clock.period`, so preparing one canonical period serves arbitrary horizons
  // in O(1) preparation work.
  const periodic: boolean =
    steady &&
    !load &&
    !figures &&
    clock.period > 0 &&
    clock.end - clock.start > clock.period;
  const domainStart: number = clock.start;
  const domainEnd: number = periodic ? clock.start + clock.period : clock.end;

  const seedTimes = new Set<number>([domainStart, domainEnd]);
  const period: number = clock.period;
  if (periodic) {
    for (const foot of clock.strides[0]!.footfalls) {
      const marks = [
        foot.touchdown,
        foot.touchdown + foot.duty * 0.5,
        foot.touchdown + foot.duty,
        foot.touchdown + (1 + foot.duty) * 0.5,
      ];
      for (const m of marks) {
        const wrapped = m - Math.floor(m);
        seedTimes.add(domainStart + wrapped * period);
      }
    }
    // Ensure at least 16 uniform phase samples across one cycle to capture
    // smooth swing-apex curvature before adaptive refinement, skipping points
    // within half a subdivision step of an existing decisive footfall mark so
    // near-coincident keys do not create artificial micro-interval rate spikes.
    const existing = [...seedTimes];
    const minGap: number = MAX_KEY_SUBDIVISION * 0.5;
    for (let k = 1; k < 16; ++k) {
      const candidate = domainStart + (period * k) / 16;
      if (!existing.some((t) => Math.abs(t - candidate) < minGap)) {
        seedTimes.add(candidate);
      }
    }
  } else {
    for (const leg of clock.route.legs) {
      if (leg.start >= domainStart && leg.start <= domainEnd)
        seedTimes.add(leg.start);
    }
    if (clock.contacts) {
      for (const limbContacts of clock.contacts) {
        for (const c of limbContacts) {
          for (
            const t of
            [c.start, c.start + c.duration * 0.5, c.start + c.duration]
          ) {
            if (t >= domainStart && t <= domainEnd) seedTimes.add(t);
          }
        }
      }
    } else if (period > 0) {
      const strideCount = Math.max(
        1,
        Math.ceil((domainEnd - domainStart) / period),
      );
      for (let s = 0; s < strideCount; ++s) {
        const baseT = domainStart + s * period;
        for (const foot of clock.strides[0]!.footfalls) {
          for (const frac of [
            foot.touchdown,
            foot.touchdown + foot.duty * 0.5,
            foot.touchdown + foot.duty,
            foot.touchdown + (1 + foot.duty) * 0.5,
          ]) {
            const t = baseT + frac * period;
            if (t >= domainStart && t <= domainEnd) seedTimes.add(t);
          }
        }
      }
    }
    for (const w of attention) {
      if (w.peak >= domainStart && w.peak <= domainEnd) seedTimes.add(w.peak);
    }
  }

  const hasClinical: boolean = limbs.some((limb) => limb.isClinical);

  // When every limb is an independent closed-form 2-bone chain (zero iterative
  // clinical solves and zero fixed-point drop rounds), certify all decisive keys
  // during preparation and evaluate the exact closed form at read time.
  if (!hasClinical) {
    const orderedTimes = [...seedTimes].sort((a, b) => a - b);
    for (const t of orderedTimes) {
      const checked = solveAt(t);
      if (!checked.success) return checked;
    }
    function evaluateClosedForm(t: number): Pose {
      const clampedT = Math.max(clock.start, Math.min(clock.end, t));
      const frame = sampleRoute(clock.route, clampedT).frame;
      frame.position.y = floor;
      const base: Pose = { root: frame, links: {}, travels: {} };
      const body = load ? load(clampedT, base) : base;
      const changed = body.root !== frame;
      const toBody = changed
        ? Rigid.preparePoint(Rigid.prepareRelative(body.root)(frame))
        : undefined;
      const up = changed
        ? Rigid.prepareLocalDirection(body.root)({ x: 0, y: 1, z: 0 })
        : undefined;
      const local = steady ? undefined : Rigid.prepareLocalPoint(frame);
      const targets = limbs.map((read) => read(clampedT, toBody, up, local)!);
      let drop: number = 0;
      for (const target of targets) drop = Math.max(drop, target.sink);
      const links: Record<string, IAutoMovieQuaternion> = Object.assign(
        Object.create(null),
        body.links,
      );
      for (const target of targets) target.apply(drop, links);
      const position = body.root.position;
      const rootFrame = {
        ...body.root,
        position: { ...position, y: position.y - drop },
      };
      const fitted: Pose = {
        root: rootFrame,
        links: { ...links },
        travels: body.travels,
      };
      return figures ? figures.pose(clampedT, fitted) : fitted;
    }
    return {
      success: true,
      value: {
        root(t: number) {
          const { position, rotation } = evaluateClosedForm(t).root;
          return { position: { ...position }, rotation: { ...rotation } };
        },
        pose(t: number): Pose {
          const fitted = evaluateClosedForm(t);
          const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
          for (const id of Object.keys(fitted.links))
            links[id] = { ...fitted.links[id]! };
          const frame = {
            position: { ...fitted.root.position },
            rotation: { ...fitted.root.rotation },
          };
          for (const window of attention) window.apply(t, frame, links);
          return {
            root: frame,
            links: { ...links },
            travels: { ...fitted.travels },
          };
        },
        peaks: attention.map((window) => window.peak),
      },
    };
  }

  // Pre-solve stance lift-off and touchdown boundaries so each clinical limb's
  // free carpus/hock stance angle is known before solving interior swing keys,
  // making swingFold C1-continuous across stance/swing transitions.
  const boundaryTimes = new Set<number>();
  if (canonicalCycle) {
    for (const foot of clock.strides[0]!.footfalls) {
      for (const m of [foot.touchdown, foot.touchdown + foot.duty]) {
        const wrapped = m - Math.floor(m);
        const t = clock.start + wrapped * period;
        if (t >= clock.start && t <= clock.end) boundaryTimes.add(t);
      }
    }
  } else if (clock.contacts) {
    for (const limbContacts of clock.contacts) {
      for (const c of limbContacts) {
        for (const t of [c.start, c.start + c.duration]) {
          if (t >= domainStart && t <= domainEnd) boundaryTimes.add(t);
        }
      }
    }
  } else if (period > 0) {
    const strideCount = Math.max(
      1,
      Math.ceil((domainEnd - domainStart) / period),
    );
    for (let s = 0; s < strideCount; ++s) {
      const baseT = domainStart + s * period;
      for (const foot of clock.strides[0]!.footfalls) {
        for (const frac of [foot.touchdown, foot.touchdown + foot.duty]) {
          const t = baseT + frac * period;
          if (t >= domainStart && t <= domainEnd) boundaryTimes.add(t);
        }
      }
    }
  }
  const orderedBoundaries = [...boundaryTimes].sort((a, b) => a - b);
  let prevBoundaryAngles: Readonly<Partial<Record<string, readonly number[]>>> | undefined;
  for (const t of orderedBoundaries) {
    const solved = solveAt(t, prevBoundaryAngles, false);
    if (!solved.success) return solved;
    recordStanceFolds(t, solved.value.key.clinicalAngles);
    prevBoundaryAngles = solved.value.key.clinicalAngles;
  }

  const orderedTimes = [...seedTimes].sort((a, b) => a - b);
  const solvedKeys: IPreparedKey[] = [];
  for (const t of orderedTimes) {
    const prevAngles = solvedKeys.length
      ? solvedKeys[solvedKeys.length - 1]!.clinicalAngles
      : undefined;
    const solved = solveAt(t, prevAngles, true);
    if (!solved.success) return solved;
    solvedKeys.push(solved.value.key);
  }

  // Gather the union of link IDs written across all keys.
  const linkIds = new Set<string>();
  const travelIds = new Set<string>();
  for (const k of solvedKeys) {
    for (const id of Object.keys(k.links)) linkIds.add(id);
    for (const id of Object.keys(k.travels)) travelIds.add(id);
  }
  const orderedLinks = [...linkIds];
  const orderedTravels = [...travelIds];

  const clinicalTurns = new Map<
    string,
    readonly ((angleDeg: number) => IAutoMovieQuaternion)[]
  >();
  for (const limb of limbs) {
    for (const spec of limb.clinicalSpec)
      clinicalTurns.set(spec.id, spec.turns);
  }

  function interpolateFittedPair(
    a: IPreparedKey,
    b: IPreparedKey,
    u: number,
    t: number,
  ): Pose {
    const frame = sampleRoute(clock.route, t).frame;
    frame.position.y = floor;
    const drop = a.drop + (b.drop - a.drop) * u;
    const bodyPos = V.addScaled(
      a.bodyOffset,
      V.subtract(b.bodyOffset, a.bodyOffset),
      u,
    );
    const bodyRot = Q.prepareSlerp(a.bodyRotation, b.bodyRotation)(u);
    const bodyFrame = Rigid.prepareCompose(frame)({
      position: bodyPos,
      rotation: bodyRot,
    });
    const root = {
      position: { ...bodyFrame.position, y: bodyFrame.position.y - drop },
      rotation: bodyFrame.rotation,
    };
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    for (const id of orderedLinks) {
      const turns = clinicalTurns.get(id);
      const angA = a.clinicalAngles[id];
      const angB = b.clinicalAngles[id];
      if (
        turns &&
        angA &&
        angB &&
        angA.length === turns.length &&
        angB.length === turns.length
      ) {
        // Interpolate clinical coordinates linearly inside their convex ROM box
        // so locked axes (e.g. twist [0, 0]) remain identically zero without SLERP drift.
        let local = Q.identity();
        for (let k = 0; k < turns.length; ++k) {
          const deg = angA[k]! + (angB[k]! - angA[k]!) * u;
          local = Q.multiply(local, turns[k]!(deg));
        }
        links[id] = local;
        continue;
      }
      const qa = a.links[id];
      const qb = b.links[id];
      if (qa && qb) links[id] = Q.prepareSlerp(qa, qb)(u);
      else if (qa) links[id] = { ...qa };
      else if (qb) links[id] = { ...qb };
    }
    const travels: Record<string, number> = Object.create(null);
    for (const id of orderedTravels) {
      const va = a.travels[id] ?? 0;
      const vb = b.travels[id] ?? 0;
      travels[id] = va + (vb - va) * u;
    }
    return { root, links, travels };
  }

  const boneMap = new Map(
    rig.entity.rig.bones.map((bone) => [bone.bone, bone]),
  );
  const effectorChains: {
    readonly id: string;
    readonly links: readonly {
      readonly id: string;
      readonly px: number;
      readonly py: number;
      readonly pz: number;
      readonly rx: number;
      readonly ry: number;
      readonly rz: number;
      readonly rw: number;
    }[];
    readonly cx: number;
    readonly cy: number;
    readonly cz: number;
  }[] = [];
  for (const limb of source.table.limbs) {
    const effector = rig.entity.effectors.find(
      (row) => row.id === limb.effector,
    )!;
    const chainLinks = effector.chain.map((id, i) => {
      const f = i === 0
        ? rest.links[id]!
        : {
            position: boneMap.get(id)!.rest.translation,
            rotation: boneMap.get(id)!.rest.rotation,
          };
      return {
        id,
        px: f.position.x,
        py: f.position.y,
        pz: f.position.z,
        rx: f.rotation.x,
        ry: f.rotation.y,
        rz: f.rotation.z,
        rw: f.rotation.w,
      };
    });
    effectorChains.push({
      id: effector.id,
      links: chainLinks,
      cx: effector.contact.position.x,
      cy: effector.contact.position.y,
      cz: effector.contact.position.z,
    });
  }

  function evalEffectorLocal(
    spec: (typeof effectorChains)[number],
    links: Readonly<Partial<Record<string, IAutoMovieQuaternion>>>,
  ): { readonly x: number; readonly y: number; readonly z: number } {
    let px = 0, py = 0, pz = 0;
    let qx = 0, qy = 0, qz = 0, qw = 1;
    for (let i = 0; i < spec.links.length; ++i) {
      const step = spec.links[i]!;
      // p += rotate(q, step.p)
      const tx = 2 * (qy * step.pz - qz * step.py);
      const ty = 2 * (qz * step.px - qx * step.pz);
      const tz = 2 * (qx * step.py - qy * step.px);
      px += step.px + qw * tx + (qy * tz - qz * ty);
      py += step.py + qw * ty + (qz * tx - qx * tz);
      pz += step.pz + qw * tz + (qx * ty - qy * tx);
      // q = q * step.r
      const nx = qw * step.rx + qx * step.rw + qy * step.rz - qz * step.ry;
      const ny = qw * step.ry - qx * step.rz + qy * step.rw + qz * step.rx;
      const nz = qw * step.rz + qx * step.ry - qy * step.rx + qz * step.rw;
      const nw = qw * step.rw - qx * step.rx - qy * step.ry - qz * step.rz;
      const local = links[step.id];
      if (local) {
        const lx = local.x, ly = local.y, lz = local.z, lw = local.w;
        qx = nw * lx + nx * lw + ny * lz - nz * ly;
        qy = nw * ly - nx * lz + ny * lw + nz * lx;
        qz = nw * lz + nx * ly - ny * lx + nz * lw;
        qw = nw * lw - nx * lx - ny * ly - nz * lz;
      } else {
        qx = nx;
        qy = ny;
        qz = nz;
        qw = nw;
      }
    }
    const tx = 2 * (qy * spec.cz - qz * spec.cy);
    const ty = 2 * (qz * spec.cx - qx * spec.cz);
    const tz = 2 * (qx * spec.cy - qy * spec.cx);
    return {
      x: px + spec.cx + qw * tx + (qy * tz - qz * ty),
      y: py + spec.cy + qw * ty + (qz * tx - qx * tz),
      z: pz + spec.cz + qw * tz + (qx * ty - qy * tx),
    };
  }

  // Adaptive span refinement during preparation: test each span once using an
  // explicit worklist stack so already-converged intervals are never re-solved.
  const refinedKeys: IPreparedKey[] = [solvedKeys[0]!];
  const stack: { readonly a: IPreparedKey; readonly b: IPreparedKey }[] = [];
  for (let i = solvedKeys.length - 2; i >= 0; --i) {
    stack.push({ a: solvedKeys[i]!, b: solvedKeys[i + 1]! });
  }
  while (stack.length > 0) {
    const { a, b } = stack.pop()!;
    const dt = b.time - a.time;
    if (dt > MAX_KEY_SUBDIVISION) {
      const mid = a.time + dt * 0.5;
      const interp = interpolateFittedPair(a, b, 0.5, mid);
      const midAngles: Record<string, readonly number[]> = Object.create(null);
      for (const id of orderedLinks) {
        const angA = a.clinicalAngles[id];
        const angB = b.clinicalAngles[id];
        if (angA && angB && angA.length === angB.length) {
          midAngles[id] = angA.map((val, k) => 0.5 * (val + angB[k]!));
        } else if (angA) {
          midAngles[id] = angA;
        }
      }
      const solvedMid = solveAt(mid, midAngles);
      if (!solvedMid.success) return solvedMid;
      const rootA = interp.root;
      const rootB = solvedMid.value.fitted.root;
      let maxErr = Math.abs(rootA.position.y - rootB.position.y);
      const sameRootRot =
        rootA.rotation.x === rootB.rotation.x &&
        rootA.rotation.y === rootB.rotation.y &&
        rootA.rotation.z === rootB.rotation.z &&
        rootA.rotation.w === rootB.rotation.w &&
        rootA.position.x === rootB.position.x &&
        rootA.position.z === rootB.position.z;
      const dyDrop = rootA.position.y - rootB.position.y;
      const toWorldA = sameRootRot ? undefined : Rigid.preparePoint(rootA);
      const toWorldB = sameRootRot ? undefined : Rigid.preparePoint(rootB);
      for (let idx = 0; idx < effectorChains.length; ++idx) {
        const spec = effectorChains[idx]!;
        const localA = evalEffectorLocal(spec, interp.links);
        const localB = evalEffectorLocal(spec, solvedMid.value.fitted.links);
        const err = sameRootRot
          ? Math.hypot(
              localA.x - localB.x,
              (localA.y - localB.y) + dyDrop,
              localA.z - localB.z,
            )
          : V.distance(toWorldA!(localA), toWorldB!(localB));
        if (err > maxErr) maxErr = err;
      }
      if (maxErr > Film.FILM_REFINEMENT) {
        stack.push({ a: solvedMid.value.key, b });
        stack.push({ a, b: solvedMid.value.key });
        continue;
      }
    }
    refinedKeys.push(b);
  }
  let keys: IPreparedKey[] = refinedKeys;

  // Strip redundant interior stride keys on compact periodic cycles while
  // certifying worst-case object-space shell error across root and all
  // effectors <= FILM_REFINEMENT (ACL nfrechette/acl@8cd67970a1
  // keyframe_stripping.h:40-130). Non-periodic multi-gait trajectories already
  // contain only adaptively refined spans and avoid O(K^2) FK stripping cost.
  if (periodic && keys.length > 2) {
    const shellRadii: number[] = [
      withers,
      ...effectorIds.map((): number => 0.05 * withers),
    ];
    const readShellFrames = (
      pose: Pose,
    ): readonly IAutoMovieRigidTransform[] => {
      const posed = rig.pose(pose);
      const out: IAutoMovieRigidTransform[] = [pose.root];
      for (const id of effectorIds) {
        const eff = posed.effectors[id]!;
        out.push({ position: eff.position, rotation: eff.rotation });
      }
      return out;
    };
    const keyTimes: number[] = keys.map((k) => k.time);
    const keyPoses: readonly (readonly IAutoMovieRigidTransform[])[] = keys.map(
      (k) => readShellFrames(interpolateFittedPair(k, k, 0, k.time)),
    );
    const stripped = Kinematics.stripKeyframesByShellError(
      keyTimes,
      keyPoses,
      shellRadii,
      Film.FILM_REFINEMENT,
      (leftIdx, rightIdx, sampleTime) => {
        const a = keys[leftIdx]!;
        const b = keys[rightIdx]!;
        const span = b.time - a.time;
        const u = span > 0
          ? Math.max(0, Math.min(1, (sampleTime - a.time) / span))
          : 0;
        return readShellFrames(interpolateFittedPair(a, b, u, sampleTime));
      },
    );
    keys = stripped.keptIndices.map((idx) => keys[idx]!);
  }

  // Read-only curve evaluation: O(log K) binary search, zero IK solves, zero throws.
  function evaluate(t: number): Pose {
    let lookupT: number = t;
    if (periodic) {
      const elapsed = t - domainStart;
      const wrapped =
        ((elapsed % period) + period) % period;
      lookupT = domainStart + wrapped;
    } else {
      lookupT = Math.max(domainStart, Math.min(domainEnd, t));
    }
    let lo = 0;
    let hi = keys.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (keys[mid]!.time <= lookupT) lo = mid;
      else hi = mid;
    }
    const a = keys[lo]!;
    const b = keys[hi]!;
    const dt = b.time - a.time;
    const u = dt > 0 ? Math.max(0, Math.min(1, (lookupT - a.time) / dt)) : 0;
    const fitted = interpolateFittedPair(a, b, u, t);
    return figures ? figures.pose(t, fitted) : fitted;
  }

  function root(t: number) {
    const { position, rotation } = evaluate(t).root;
    return { position: { ...position }, rotation: { ...rotation } };
  }

  function pose(t: number): Pose {
    const fitted = evaluate(t);
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    for (const id of Object.keys(fitted.links))
      links[id] = { ...fitted.links[id]! };
    const frame = {
      position: { ...fitted.root.position },
      rotation: { ...fitted.root.rotation },
    };
    for (const window of attention) window.apply(t, frame, links);
    return { root: frame, links: { ...links }, travels: { ...fitted.travels } };
  }

  return {
    success: true,
    value: { pose, root, peaks: attention.map((window) => window.peak) },
  };
}
