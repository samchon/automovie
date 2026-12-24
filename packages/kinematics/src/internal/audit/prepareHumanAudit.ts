import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
  AutoMovieGeometryRomTolerance as tolerance,
} from "@automovie/geometry";
import { AutoMovieHumanAnkleDorsiflexion } from "@automovie/human";
import type {
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMovieConstraintError,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FOOT_BEARING as BEARING } from "../human-support/FOOT_BEARING";
import { motionFinding } from "../motion/motionFinding";
import { rigsOf } from "../performance/retainedRigs";
import { balanceSample } from "./balanceSample";
import { humanSignature } from "./humanSignature";
import { placeFinding } from "./placeFinding";
import { prepareContinuity } from "./prepareContinuity";
import { prepareJointRates } from "./prepareJointRates";
import { preparePairs } from "./preparePairs";
import { prepareRange } from "./prepareRange";
import { readSupport } from "./readSupport";
import { sameJointFrames } from "./sameJointFrames";

// HUMAN_AUDIT_PLANT_SPEED at c86e551ac2^, metres per second in the support frame.
const PLANT_SPEED = 0.05;
// Seconds to each side over which the pressure is averaged, and the least a side
// can offer. A second difference over h weighs the pressure by a triangle, so its
// mean stays in the hull of the supports of those seconds. The exact fit's
// millimetre moves the mean by 2 mm / (h² g / height), 2 cm at a tenth of a
// second but 12 cm over one film frame.
const PRESSURE_SPAN = 0.1;
const PRESSURE_LEAST = 1 / 24;

export function prepareHumanAudit(
  reader: Reader, id: string, full: boolean, interval: Reader["interval"],
  displayed?: Parameters<typeof prepareContinuity>[3],
) {
  const rig = rigsOf(reader)?.get(id);
  // Independently summed events can be adjacent doubles. At this one
  // clock tick a single rounding of a body-sized FK coordinate can look
  // like metres per second. Keep both samples and every resolved jump.
  const resolution = Number.EPSILON * (rig?.stature ?? 0);
  function rounded(a: Vector, b: Vector, start: number, end: number): boolean {
    return end - start <= Number.EPSILON * end && Math3.adjacentFloat64(start, true) === end &&
      V.horizontalDistance(a, b) <= resolution;
  }
  function groundSpeed(
    a: Vector,
    b: Vector,
    start: number,
    end: number,
  ): number {
    return rounded(a, b, start, end)
      ? 0
      : V.horizontalDistance(a, b) / (end - start);
  }
  const profile = rig?.geometry ?? rig?.segments ?? rig?.profile;
  const path = full
    ? prepareContinuity(reader, id, true, displayed)
    : undefined;
  const self = full && profile ? preparePairs(profile, null) : undefined;
  let solids: { bone: string; lowest: ReturnType<typeof Geometry.preparePhysicalShapeBoundsLowest> }[] | undefined;
  if (full && profile) {
    solids = [];
    for (let i = 0; i < profile.segments.length; ++i) {
      const segment = profile.segments[i]!;
      for (let j = 0; j < segment.shapes.length; ++j)
        solids.push({
          bone: segment.bone,
          lowest: Geometry.preparePhysicalShapeBoundsLowest(segment.shapes[j]!),
        });
    }
  }
  const range = prepareRange(rig?.skeleton);
  const actions = reader.actions.filter((a) => a.performer === id && a.interval.end >= interval.start &&
    a.interval.start <= interval.end);
  const releasedSimulations = reader.simulations.filter(({ window }) =>
    window.released?.includes(id),
  );
  const freeBaseActions = actions.filter((a) =>
    a.entryBase === a.exitBase && (a.entryBase === "airborne" || a.entryBase === "immersed"));

  const initial = new Map<Reader.IContact, Map<string, Vector>>();
  const worst = new Map<string, Human.IFinding>();
  const errors = new Map<string, IAutoMovieConstraintError>();
  const faults: Human.IFinding[] = [];
  const samples: number[] = [];
  let firstCenter: Vector | null = null;
  let priorFeet: Reader.IContact[] = [];
  let previousLoads: Reader.IContact[] = [];
  const airborne = rig?.airborne ?? [];
  let priorTime: number | undefined;
  let touched = false;
  let previous: Vector | null = null;
  let secant: Vector | undefined;
  let baseline = 0;
  let previousMass: Vector | null = null;
  // The mass path since the last flight, and the bearing instants on it that
  // still wait for a later sample.
  let trail: { time: number; center: Vector; supports: typeof previousSupports }[] = [];
  let pending: { time: number; center: Vector; velocity: Vector; supports: typeof previousSupports }[] = [];
  let previousSole: ReturnType<typeof humanSignature>["sockets"] | undefined;
  let floor: { contact: Reader.IContact; local: ReturnType<typeof Rigid.prepareLocalPoint> } | undefined;
  // The ground under each foot's own last contact. Feet can bear on two treads.
  const treads: { leftFoot: typeof floor; rightFoot: typeof floor } = {
    leftFoot: undefined,
    rightFoot: undefined,
  };
  const landings = {
    leftFoot: [] as { start: number; height: number }[],
    rightFoot: [] as { start: number; height: number }[],
  };
  function heightOf({ support }: Reader.IContact): number {
    return support.kind === "ground"
      ? (support.frame?.position.y ?? support.height ?? 0)
      : 0;
  }
  if (full) {
    for (const c of reader.contacts)
      if (
        c.performer === id &&
        c.support.kind === "ground" &&
        (c.part === "leftFoot" ||
        c.part === "rightFoot")
      )
        landings[c.part].push({ start: c.start, height: heightOf(c) });
    landings.leftFoot.sort((a, b) => a.start - b.start);
    landings.rightFoot.sort((a, b) => a.start - b.start);
  }
  /** A sole can pass below the higher of two treads, never below the lower one. */
  function touches(y: number, higher: boolean): boolean {
    return y <= BEARING && (!higher || y >= -BEARING);
  }
  let previousSupports: NonNullable<ReturnType<typeof readSupport>>[] = [];
  const lastPlant = new Map<Reader.IContact, { anchor: string; local: Vector; time: number }>();
  const rates = path && prepareJointRates(path.sample, record, unresolved);
  let previousJoints: ReturnType<typeof humanSignature>["joints"] | undefined;
  function unresolved(
    axis: string,
    time: number,
    reason: string,
    path = id,
  ): void {
    const key = path === id ? axis : `${axis}\0${path}`;
    if (errors.has(key)) return;
    errors.set(key, {
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      axis,
      path,
      value: time,
      expected: "retained evidence for " + axis,
      reason,
      location: { filmTime: time },
      fix: "Supply the required physical profile, supports and observations.",
    });
  }
  function record(
    check: string,
    time: number,
    where: string,
    value: number,
    limit: number,
  ): void {
    if (Math3.overflowsBinary64(value))
      unresolved(check, time, "The measurement is unrepresentable.");
    else if (value > limit && value > (worst.get(check)?.value ?? -Infinity))
      worst.set(check, placeFinding(reader, id, time, check, where, value, limit));
  }
  function timing(time: number, text: string): void {
    faults.push(placeFinding(reader, id, time, "timing", text, 0, 0));
  }
  if (full) {
    for (const row of actions) {
      const { start, end } = row.interval;
      if (
        end < start ||
        (row.decisive !== null &&
        (row.decisive < start ||
        row.decisive > end))
      )
        timing(start, row.action + " has an invalid interval or decisive instant.");
      for (let i = 0; i < row.instants.length; ++i) {
        const instant = row.instants[i]!;
        if (!(start <= instant.filmSecond && instant.filmSecond <= end))
          timing(start, row.action + " has an out-of-range anchor " + instant.name + ".");
      }
      for (let i = 0; i < row.events.length; ++i) {
        const instant = row.events[i]!;
        if (!(start <= instant.filmSecond && instant.filmSecond <= end))
          timing(start, row.action + " has an out-of-range anchor " + instant.name + ".");
      }
    }
    for (const c of reader.contacts) {
      if (
        c.performer !== id ||
        c.end < interval.start ||
        c.start > interval.end
      )
        continue;
      if (c.start > c.end || !actions.some((a) => a.action === c.action &&
          a.interval.start <= c.start && c.end <= a.interval.end))
        timing(c.start, c.action + " has an invalid " + c.part + " window.");
    }
  }
  function capture(
    time: number,
    center: Vector,
    velocity: Vector,
    supports: typeof previousSupports,
  ): void {
    const rest = velocity.x === 0 && velocity.y === 0 && velocity.z === 0;
    if (rest || time === interval.end)
      place(time, "capture point", balanceSample.capture(center, velocity, supports));
    else pending.push({ time, center, velocity, supports });
  }
  function place(time: number, where: string, outside: number | null): void {
    if (outside === null)
      unresolved("balance", time, "A horizontal support polygon and mass height are required.");
    else {
      samples.push(time);
      record("balance", time, where, outside, 0);
    }
  }
  /** Judge the bearing instants that now have a neighbour on both sides. */
  function press(closed: boolean): void {
    const waiting: typeof pending = [];
    for (const row of pending) {
      const { time, center } = row;
      let before = trail[0] && trail[0].time <= time - PRESSURE_LEAST ? 0 : -1;
      for (
        let i = 0;
        i < trail.length && trail[i]!.time <= time - PRESSURE_SPAN;
        ++i
      )
        before = i;
      let after = trail.findIndex((mass) => mass.time >= time + PRESSURE_SPAN);
      if (after < 0 && !closed) {
        waiting.push(row);
        continue;
      }
      if (
        after < 0 &&
        trail.length &&
        trail.at(-1)!.time >= time + PRESSURE_LEAST
      )
        after = trail.length - 1;
      if (before < 0 || after < 0) {
        // A path that opens or breaks here has one sided evidence. It has to
        // hold the body the way an end does.
        place(
          time,
          "capture point",
          balanceSample.capture(center, row.velocity, row.supports),
        );
        continue;
      }
      const a = trail[before]!, b = trail[after]!;
      const supports = [
        ...new Set([...row.supports, ...trail.slice(before, after + 1).flatMap((
          mass,
        ) => mass.supports)]),
      ];
      const incoming = V.scale(
        V.subtract(center, a.center),
        1 / (time - a.time),
      );
      const outgoing = V.scale(
        V.subtract(b.center, center),
        1 / (b.time - time),
      );
      place(
        time,
        "centre of pressure",
        balanceSample.pressure(
          center,
          V.scale(V.subtract(outgoing, incoming), 2 / (b.time - a.time)),
          supports,
        ),
      );
    }
    pending = waiting;
  }
  function observe(
    sample: Reader.ISample, row: Reader.ISubject, bearing: Reader.IContact[],
    world?: Parameters<typeof humanSignature>[2],
  ) {
    const time = sample.filmSecond;
    const signature = humanSignature(row, rig, world);
    const center = signature.centre();
    const feet: Reader.IContact[] = [];
    // A limb resting on the performer's own body exchanges an internal
    // force. It presses that limb but cannot carry the body.
    const internal = (c: Reader.IContact) => c.support.kind === "person" &&
      c.support.subject === id;
    const external = bearing.some(internal)
      ? bearing.filter((c) => !internal(c))
      : bearing;
    let solved = false;
    for (let i = 0; i < releasedSimulations.length; ++i) {
      const w = releasedSimulations[i]!.window;
      if (w.start <= time && time <= w.end) {
        solved = true;
        break;
      }
    }
    const supports: typeof previousSupports = [];
    const lastFloor = floor;
    const { leftFoot: leftTread, rightFoot: rightTread } = treads;
    let incoming: typeof floor;
    floor = undefined;
    let hasGrip = false;
    let hasGround = false;
    let allLoaded = external.length > 0;
    let hasLeftFoot = false;
    let hasRightFoot = false;
    for (let i = 0; i < bearing.length; ++i) {
      const c = bearing[i]!;
      const carries = external === bearing || !internal(c);
      const isLeft = c.part === "leftFoot", isRight = c.part === "rightFoot";
      if (isLeft) hasLeftFoot = true;
      if (isRight) hasRightFoot = true;
      if (carries) {
        if (isLeft || isRight) feet.push(c);
        if (c.kind === "grip") hasGrip = true;
        if (c.load === undefined) allLoaded = false;
      }
      if (c.support.kind === "ground") hasGround = true;
      const support = readSupport(reader, sample, signature, c);
      if (carries && support?.patch.length) supports.push(support);
      if (
        full &&
        !solved &&
        carries &&
        support &&
        (c.part === "leftFoot" ||
        c.part === "rightFoot" ||
        c.support.kind === "ground")
      ) {
        const isIncoming = c === lastFloor?.contact;
        const continues = c.end > time;
        const floorContinues = floor ? floor.contact.end > time : false;
        const isFoot = c.part === "leftFoot" || c.part === "rightFoot";
        const floorIsFoot = floor &&
          (floor.contact.part === "leftFoot" ||
          floor.contact.part === "rightFoot");
        const winsFloor = !floor || (continues && !floorContinues) ||
          (continues === floorContinues &&
            ((isFoot &&
            !floorIsFoot) ||
            (isFoot === !!floorIsFoot &&
            c.end > floor.contact.end)));
        if (isIncoming || winsFloor || isFoot) {
          // A rotated bar affordance (such as a ladder rung whose local +Y faces horizontally)
          // does not align local +Y with vertical up; measure free-foot clearance and horizontal
          // skate in a level frame at the bearing height while keeping ground/level frames exact.
          const levelFrame = support.frame.rotation.x || support.frame.rotation.z
            ? {
                position: support.point ?? support.frame.position,
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              }
            : support.frame;
          const placed = {
            contact: c,
            local: Rigid.prepareLocalPoint(levelFrame),
          };
          if (isIncoming) incoming = placed;
          if (winsFloor) floor = placed;
          if (c.part === "leftFoot" || c.part === "rightFoot")
            treads[c.part] = c.support.kind === "ground" ? placed : undefined;
        }
      }
      if (!full || solved || (c.kind !== "plant" &&
        c.kind !== "pivot"))
        continue;
      if (!support?.local) {
        unresolved("slip", time, "Missing displayed contact point.");
        unresolved("lift", time, "Missing displayed contact point.");
        unresolved("afloat", time, "Missing displayed contact point.");
        continue;
      }
      let anchors = initial.get(c);
      if (!anchors) initial.set(c, anchors = new Map<string, Vector>());
      let origin = anchors.get(support.anchor);
      if (!origin) anchors.set(support.anchor, origin = support.local);
      const slip = V.horizontalDistance(origin, support.local);
      record("slip", time, c.part, slip, Film.FILM_SLIP);
      const y = support.local.y - (c.support.kind === "ground" ? 0 : origin.y);
      record("lift", time, c.part, y, Film.FILM_SLIP);
      if (c.support.kind === "ground")
        record("afloat", time, c.part, y, BEARING);
      if (c.kind === "plant") {
        const last = lastPlant.get(c);
        if (
          last &&
          last.time === priorTime &&
          last.anchor === support.anchor &&
          time > last.time
        )
          record("loose", time, c.part,
            groundSpeed(last.local, support.local, last.time, time), PLANT_SPEED);
        lastPlant.set(c, {
          anchor: support.anchor,
          local: support.local,
          time,
        });
      }
    }
    // The ground does not move. Its frame outlives the last contact on it,
    // so a body lifted onto a bar or a ledge still has a measured floor.
    if (full && !solved && lastFloor?.contact.support.kind === "ground") {
      floor ??= lastFloor;
      incoming ??= lastFloor;
    }
    let airborneCrossed = false;
    if (priorTime !== undefined && time > priorTime) {
      for (let i = 0; i < airborne.length; ++i) {
        const span = airborne[i]!;
        if (span.start < time && span.end > priorTime) {
          airborneCrossed = true;
          break;
        }
      }
    }
    if (
      full &&
      !solved &&
      previousJoints &&
      priorTime !== undefined &&
      time > priorTime
    ) {
      let hasGroundBefore = false;
      if (hasGround) {
        for (let i = 0; i < bearing.length; ++i) {
          const c = bearing[i]!;
          if (c.support.kind === "ground" && c.start < time) {
            hasGroundBefore = true;
            break;
          }
        }
      }
      let hasTorsoBear = false;
      if (!hasGroundBefore) {
        for (let i = 0; i < bearing.length; ++i) {
          const c = bearing[i]!;
          if (c.kind === "bear" && c.support.kind === "person" && c.support.subject !== id &&
              (c.part === "chest" || c.part === "back" || c.part === "seat")) {
            hasTorsoBear = true;
            break;
          }
        }
      }
      const suspended = !hasGroundBefore && hasTorsoBear;
      for (let s = 0; s < 2; ++s) {
        const side = s === 0 ? "Left" : "Right";
        const part = s === 0 ? "leftFoot" : "rightFoot";
        const now = signature.point(part), was = previousJoints.get(part)?.position;
        if (!now || !was || suspended || airborneCrossed) continue;
        let footBefore = false;
        for (let i = 0; i < feet.length; ++i) {
          const c = feet[i]!;
          if (c.part === part && c.start < time) {
            footBefore = true;
            break;
          }
        }
        if (footBefore) continue;
        // A free foot left its own tread and lands on another one. The
        // foot that bears meanwhile can stand higher or lower than both.
        const left = s === 0 ? leftTread : rightTread;
        const landed = treads[part];
        const from = left ?? lastFloor, to = left ?? incoming;
        const next = left && landings[part].find((c) => c.start >= time);
        const descends = !!left &&
          !!next &&
          next.height < heightOf(left.contact);
        const ascends = !!left &&
          !!landed &&
          heightOf(landed.contact) > heightOf(left.contact);
        if (!from || !to || !previousSole) {
          if (!V.equals(now, was))
            unresolved("skate", time, "Missing continuous support frame for the free foot.");
          continue;
        }
        const a = previousSole(side), b = signature.sockets(side);
        if (!a || !b) {
          if (!V.equals(now, was))
            unresolved("skate", time, "Missing displayed sole points for the free foot.");
          continue;
        }
        for (let i = 0; i < a.length; ++i) {
          const x = from.local(a[i]!), y = to.local(b[i]!);
          if (touches(x.y, descends) && touches(y.y, descends))
            record("skate", time, part, groundSpeed(x, y, priorTime, time), PLANT_SPEED);
          if (!landed || landed === left) continue;
          const u = landed.local(a[i]!), v = landed.local(b[i]!);
          if (touches(u.y, ascends) && touches(v.y, ascends))
            record("skate", time, part, groundSpeed(u, v, priorTime, time), PLANT_SPEED);
        }
      }
    }
    previousSole = signature.sockets;
    if (solved || !center || airborneCrossed) {
      press(true);
      trail = [];
    }
    if (!solved && center && (!trail.length ||
      time > trail.at(-1)!.time))
      trail.push({ time, center, supports });
    // Grip loads participate in statics only. At a contact handoff the
    // inclusive windows can overlap, so never extend a secant across it.
    if (!solved && hasGrip && supports.length !== external.length)
      unresolved("statics", time, "A loaded grip lacks a displayed material frame.");
    const double = !solved &&
      feet.length === 2 &&
      external.length === 2 &&
      feet[0]!.part !== feet[1]!.part;
    const covered = double && center && supports.length === feet.length;
    const adjacent = covered && previous && priorTime !== undefined && time > priorTime &&
      priorFeet.length === 2 && feet[0] === priorFeet[0] && feet[1] === priorFeet[1] &&
      !airborneCrossed;
    // Both feet can share a single instant: one takes over from the other,
    // or one touches while the other keeps bearing.
    const touch = covered && !adjacent &&
      Math.max(feet[0]!.start, feet[1]!.start) === Math.min(feet[0]!.end, feet[1]!.end);
    if (!adjacent) secant = undefined;
    if (firstCenter && !adjacent) {
      // A touch at the opening has only the outgoing secant of its bearing foot.
      if (
        touched &&
        center &&
        !solved &&
        !airborneCrossed &&
        priorFeet.some((
        c,
      ) => feet.includes(c))
      )
        capture(priorTime!, firstCenter, rounded(firstCenter, center, priorTime!, time) ? { x: 0, y: 0, z: 0 }
          : V.scale(V.subtract(center, firstCenter), 1 / (time - priorTime!)), previousSupports);
      else unresolved("balance", priorTime!, "No neighbouring observation on the same bearing feet.");
      firstCenter = null;
    }
    if (double && !covered)
      unresolved("balance", time, "The mass profile or a bearing patch is missing.");
    else if (adjacent && previous && center && priorTime !== undefined) {
      // Pinocchio b4a22836 unittest/com.cpp:239-252. Sampled secants only.
      // Keep the preceding origin for two observations separated only
      // by rounding. Never extend that baseline across a contact change.
      if (!rounded(previous, center, priorTime, time)) {
        secant = previous;
        baseline = priorTime;
      }
      const velocity = secant
        ? V.scale(V.subtract(center, secant), 1 / (time - baseline))
        : { x: 0, y: 0, z: 0 };
      if (firstCenter)
        capture(priorTime, firstCenter, velocity, previousSupports);
      capture(time, center, velocity, supports);
      firstCenter = null;
    } else if (touch && previousMass && priorTime !== undefined && time > priorTime &&
        (feet[0]!.start <= priorTime ||
          feet[1]!.start <= priorTime) && !airborneCrossed) {
      // A touch has no interior double-support sample. Measure its incoming
      // secant on the foot that was already bearing, before impact.
      capture(
        time,
        center,
        V.scale(V.subtract(center, previousMass), 1 / (time - priorTime)),
        supports,
      );
    } else if (covered) firstCenter = center;
    else if (!solved && !external.length) {
      let excused = false;
      for (let i = 0; i < airborne.length; ++i) {
        const span = airborne[i]!;
        if (span.start <= time && time <= span.end) {
          excused = true;
          break;
        }
      }
      if (!excused) {
        for (let i = 0; i < freeBaseActions.length; ++i) {
          const interval = freeBaseActions[i]!.interval;
          if (interval.start <= time && time <= interval.end) {
            excused = true;
            break;
          }
        }
      }
      if (!excused)
        unresolved("balance", time, "The performance has no resolved bearing contacts.");
    }
    press(false);
    const oldest = (pending[0]?.time ?? time) - PRESSURE_SPAN;
    while (trail.length > 1 && trail[1]!.time <= oldest) trail.shift();
    if (rates && previousJoints && priorTime !== undefined)
      rates(previousJoints, signature.joints, priorTime, time);
    priorFeet = covered ? feet : [];
    touched = !!touch;
    previousMass = solved ? null : center;
    previous = covered ? center : null;
    priorTime = time;
    previousSupports = supports;
    if (!full) return signature;
    if (path && !path.observe(time, signature.joints)) {
      unresolved("jump", time, "A joint pose is missing or changed identity.");
      unresolved("turn", time, "A joint pose is missing or changed identity.");
    }
    let stationary = false;
    if (
      !solved &&
      allLoaded &&
      previousJoints &&
      previousLoads.length === external.length
    ) {
      let sameLoads = true;
      for (let i = 0; i < external.length; ++i) {
        if (external[i] !== previousLoads[i]) {
          sameLoads = false;
          break;
        }
      }
      if (sameLoads)
        stationary = sameJointFrames(previousJoints, signature.joints);
    }
    previousLoads = external;
    previousJoints = signature.joints;
    const overlap = self?.(signature.joints);
    if (!overlap)
      unresolved("tangle", time, "Self-contact requires posed physical segments.");
    else record("tangle", time, overlap.where, overlap.depth, Film.FILM_SELF);
    const measured = range(row);
    if (!measured)
      unresolved("range", time, "No displayed joint coordinates were retained.");
    else record("range", time, measured.where, measured.value, tolerance);
    for (let i = 0; i < row.limbs.length; ++i) {
      const limits = row.limbs[i]!.limits;
      for (let j = 0; j < limits.length; ++j) {
        const limit = limits[j]!;
        record(
          "range",
          time,
          limit.joint + "." + limit.axis,
          limit.excessDegrees,
          tolerance,
        );
      }
    }
    if (!solved && row.motion) {
      const joints = row.motion.pose.joints;
      for (let i = 0; i < joints.length; ++i) {
        const joint = joints[i]!;
        if (((joint.bone === "leftFoot" &&
          !hasLeftFoot) ||
          (joint.bone === "rightFoot" &&
          !hasRightFoot)) &&
            joint.flexion !== null)
          record("unloaded", time, joint.bone, joint.flexion, AutoMovieHumanAnkleDorsiflexion.unloaded + tolerance);
      }
    }
    if (stationary) {
      if (!center || !rig?.stature || supports.length !== external.length)
        unresolved("statics", time, "Load-weighted statics require body mass, contact points and measured stature.");
      // For a decoded track, stationarity here means a zero sampled
      // secant across identical displayed carriers and unchanged loads.
      else if (
        !world &&
        (row.velocity === null ||
        row.angularVelocity === null)
      )
        unresolved("statics", time, "The pose has no unique rate.");
      else if (world || (row.velocity && row.angularVelocity &&
          V.length(row.velocity) === 0 && V.length(row.angularVelocity) === 0)) {
        let total = 0;
        let sum: Vector = { x: 0, y: 0, z: 0 };
        for (let i = 0; i < external.length; ++i) {
          const c = external[i]!;
          const support = supports[i]!;
          const point = c.kind !== "grip" && c.material
            ? Rigid.preparePoint(support.frame)(c.material.point)
            : support.point;
          if (!point) {
            unresolved("statics", time, "A load has no material point.");
            break;
          }
          total += c.load!;
          sum = V.addScaled(sum, point, c.load!);
        }
        if (total > 0 && !errors.has("statics"))
          record("statics", time, "load centre", V.horizontalDistance(center, V.scale(sum, 1 / total)),
            0.02 * rig.stature);
      }
    }
    if (hasGround) {
      for (let i = 0; i < bearing.length; ++i) {
        const c = bearing[i]!;
        if (c.support.kind !== "ground") continue;
        const ground = c.support;
        const relative = ground.frame && Rigid.prepareRelative(ground.frame);
        if (!solids?.length)
          unresolved("floor", time, "Floor clearance requires posed physical segments.");
        if (solids) {
          for (let j = 0; j < solids.length; ++j) {
            const solid = solids[j]!;
            const frame = signature.joints.get(solid.bone);
            if (!frame) unresolved("floor", time, "A segment pose is missing.");
            else record("floor", time, solid.bone, relative ? -solid.lowest(relative(frame)) :
              (ground.height ?? 0) - solid.lowest(frame), Film.FILM_SLIP);
          }
        }
      }
    }
    return signature;
  }
  function finish(): Motion.ICheck {
    press(true);
    if (firstCenter && priorTime !== undefined)
      unresolved("balance", priorTime, "The capture point needs a neighbouring mass observation.");
    const failure = worst.get("balance");
    const error = errors.get("balance");
    return {
      condition: ["human-balance", id],
      interval,
      samples,
      evidence: [],
      verdict: failure
        ? {
            type: "violation",
            representation: "proxy",
            witness: { filmTime: failure.time },
          }
        : error
          ? { type: "undecided", representation: "proxy", reason: error.reason }
          : samples.length
            ? { type: "sampled" }
            : { type: "empty" },
      findings: error
        ? [
            motionFinding(
              "motion.audit",
              "uncertain",
              [id, "balance"],
              id,
              error.expected,
              error.reason,
              error.fix,
            ),
          ]
        : [],
    };
  }
  return { observe, finish, errors, worst, faults, profile, unresolved, path };
}
