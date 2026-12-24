import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTargetProportional as Proportional,
  AutoMovieHumanSide as Side,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "./IHumanSelection";

const ZERO: Vector = { x: 0, y: 0, z: 0 };
const IDENTITY: Frame = { position: ZERO, rotation: Q.identity() };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };
const UP: Vector = { x: 0, y: 1, z: 0 };
const YAW = Q.prepareAxisAngle(UP);

/** Resolve footing and lead together from the same entered support contacts. */
export function enteredStance(
  state: StanceState,
  performer: string,
): { readonly lead?: Side; readonly oneFooted: boolean } {
  let root: Frame = state.spawn?.(performer) ?? IDENTITY;
  const sole: Record<Side, Vector> = {
    left: root.position,
    right: root.position,
  };
  const bearing: Record<Side, boolean> = { left: true, right: true };
  let measures: ReadonlyMap<keyof IAutoMovieBodyMeasure, number> | undefined;
  let measuresLoaded = false;
  const readMeasures = (): ReadonlyMap<keyof IAutoMovieBodyMeasure, number> | undefined => {
    if (!measuresLoaded) {
      measuresLoaded = true;
      measures =
        performer === state.performer ? state.body?.()?.rig.measures : undefined;
    }
    return measures;
  };

  const relevant: IHumanAction[] = [];
  for (let i = 0; i < state.previous.length; ++i) {
    const item = state.previous[i]!;
    if (item.row.performer === performer && item.row.entry <= state.start)
      relevant.push(item);
  }
  if (relevant.length > 1) relevant.sort((a, b) => a.row.entry - b.row.entry);

  for (const action of relevant) {
    const { row, parts } = action;
    const cutoff = Math.min(state.start, row.interval.end);
    const completed = row.interval.end <= state.start;
    const actionRoot = root;

    // Completed root-moving locomotion actions reset stance to level at their exit frame.
    if (completed) {
      const exit: Frame | undefined =
        action.tumble && instantOf(action, "end", Infinity) === row.interval.end ? action.tumble.exit
          : action.climb && row.entry + action.climb.arrival <= row.interval.end ? action.climb.exit
          : action.aerial && instantOf(action, "end", Infinity) === row.interval.end ? action.aerial.exit
          : action.step && instantOf(action, action.step.times.trailContact, Infinity) <= row.interval.end ? action.step.exit
          : action.travel && !action.travel.refusal &&
              row.entry + (action.travelOffset ?? 0) + action.travel.seconds <= row.interval.end
            ? action.travel.exit
            : undefined;
      if (exit) {
        root = exit;
        sole.left = exit.position;
        sole.right = exit.position;
        bearing.left = true;
        bearing.right = true;
        continue;
      }
    }

    for (const part of parts) {
      if (part.type === "support") {
        const { contacts, stances, keys } = part.props;
        if (keys?.length) {
          let yaw: number | undefined;
          for (const key of keys) {
            const t = instantOf(action, key.time, Infinity);
            if (t <= cutoff && typeof key.posture === "object" && "yaw" in key.posture &&
                typeof key.posture.yaw === "number") yaw = key.posture.yaw;
          }
          if (yaw !== undefined)
            root =
              { ...actionRoot, rotation: Q.multiply(actionRoot.rotation, YAW(yaw)) };
        }
        if (contacts?.length) {
          const seen: Record<Side, boolean> = { left: false, right: false };
          const active: Record<Side, boolean> = { left: false, right: false };
          for (const contact of contacts) {
            if (contact.effector.type !== "foot") continue;
            const side = contact.effector.side;
            const cStart = instantOf(action, contact.start, row.entry);
            const cEnd = instantOf(action, contact.end, row.interval.end);
            if (cStart > cutoff) continue;
            seen[side] = true;
            const placed = contact.target && "type" in contact.target && contact.target.type !== "seat"
              ? resolveFootTarget(
                  contact.target,
                  actionRoot,
                  sole,
                  state,
                  performer,
                  readMeasures(),
                )
              : undefined;
            if (placed) sole[side] = placed;
            if (cEnd >= cutoff) active[side] = true;
          }
          if (seen.left || seen.right) {
            bearing.left = active.left;
            bearing.right = active.right;
          }
        }
        if (stances?.length) {
          let latest: typeof stances[number] | undefined;
          let latestTime = -Infinity;
          for (const stance of stances) {
            const t = instantOf(action, stance.time, Infinity);
            if (t <= cutoff && t >= latestTime) {
              latest = stance;
              latestTime = t;
            }
          }
          if (latest) {
            bearing.left = false;
            bearing.right = false;
            for (const contact of latest.contacts) {
              if (contact.effector.type !== "foot") continue;
              const side = contact.effector.side;
              bearing[side] = true;
              const placed = contact.target && "type" in contact.target && contact.target.type !== "seat"
                ? resolveFootTarget(
                    contact.target,
                    actionRoot,
                    sole,
                    state,
                    performer,
                    readMeasures(),
                  )
                : undefined;
              if (placed) sole[side] = placed;
            }
          }
        }
      } else if (part.type === "footwork") {
        for (const step of part.props.steps) {
          const leave = instantOf(action, step.leave, row.entry);
          const land = instantOf(action, step.time, row.interval.end);
          if (land <= cutoff) {
            const placed = resolveFootTarget(
              step.target,
              actionRoot,
              sole,
              state,
              performer,
              readMeasures(),
            );
            if (placed) sole[step.side] = placed;
            bearing[step.side] = true;
          } else if (leave <= cutoff) {
            bearing[step.side] = false;
          }
        }
      } else if (part.type === "contact") {
        if (part.props.part === "leftFoot" || part.props.part === "rightFoot") {
          const side: Side = part.props.part === "leftFoot" ? "left" : "right";
          const cStart = instantOf(action, part.props.start, row.entry);
          const cEnd = instantOf(action, part.props.end, row.interval.end);
          if (cStart <= cutoff) bearing[side] = cEnd >= cutoff;
        }
      } else if (!completed && part.type === "strike" &&
          (part.props.limb === "leftLeg" || part.props.limb === "rightLeg")) {
        const side: Side = part.props.limb === "leftLeg" ? "left" : "right";
        bearing[side] = false;
      }
    }
  }

  if (bearing.left !== bearing.right)
    return { lead: bearing.left ? "right" : "left", oneFooted: true };
  const heading = Q.rotateVector(root.rotation, FORWARD);
  const delta = V.dot(V.subtract(sole.left, sole.right), heading);
  return {
    lead: delta > Film.FILM_REFINEMENT
      ? "left"
      : delta < -Film.FILM_REFINEMENT
        ? "right"
        : undefined,
    oneFooted: false,
  };
}

type StanceState = Pick<IHumanSelection, "previous" | "start" | "spawn" | "performer" | "body" | "station">;

function instantOf(
  action: IHumanAction,
  name: string | undefined,
  fallback: number,
): number {
  if (name === undefined) return fallback;
  const instants = action.row.instants;
  for (let i = 0; i < instants.length; ++i) {
    const item = instants[i]!;
    if (item.name === name) return item.filmSecond;
  }
  return fallback;
}

function proportionalDistance(
  length: Proportional.IDistance | undefined,
  performer: string,
  measures: ReadonlyMap<keyof IAutoMovieBodyMeasure, number> | undefined,
): number {
  if (!length) return 0;
  let distance = length.metres ?? 0;
  if (
    length.shares &&
    (length.person === undefined ||
    length.person === performer) &&
    measures
  ) {
    for (
      const name of
      Object.keys(length.shares) as (keyof IAutoMovieBodyMeasure)[]
    ) {
      const share = length.shares[name];
      if (!share) continue;
      const measurement = measures.get(name);
      if (measurement !== undefined) distance += share * measurement;
    }
  }
  return distance;
}

function resolveFootTarget(
  target: Target | undefined,
  root: Frame,
  sole: Readonly<Record<Side, Vector>>,
  state: StanceState,
  performer: string,
  measures: ReadonlyMap<keyof IAutoMovieBodyMeasure, number> | undefined,
): Vector | undefined {
  if (!target) return undefined;
  if (target.type === "world") return target.transform.position;
  if (target.type === "root") {
    return target.entity === undefined
      ? root.position
      : state.station?.(target.entity)?.position;
  }
  if (target.type === "site") {
    if (target.entity === undefined) {
      if (target.site === "soleLeft") return sole.left;
      if (target.site === "soleRight") return sole.right;
      return undefined;
    }
    return state.station?.(target.entity, target.site)?.position;
  }
  if (target.type === "between") {
    const a = resolveFootTarget(
      target.a,
      root,
      sole,
      state,
      performer,
      measures,
    );
    const b = resolveFootTarget(
      target.b,
      root,
      sole,
      state,
      performer,
      measures,
    );
    if (!a || !b) return undefined;
    const share = target.share ?? 0.5;
    return {
      x: a.x + (b.x - a.x) * share,
      y: a.y + (b.y - a.y) * share,
      z: a.z + (b.z - a.z) * share,
    };
  }
  if (target.type === "offset") {
    const base = resolveFootTarget(
      target.of,
      root,
      sole,
      state,
      performer,
      measures,
    );
    if (!base) return undefined;
    if (target.axes === "world") return V.add(base, target.transform.position);
    return V.add(
      base,
      Q.rotateVector(root.rotation, target.transform.position),
    );
  }
  if (target.type === "proportional") {
    const base = resolveFootTarget(
      target.of,
      root,
      sole,
      state,
      performer,
      measures,
    );
    if (!base) return undefined;
    const local: Vector = {
      x: proportionalDistance(target.x, performer, measures),
      y: proportionalDistance(target.y, performer, measures),
      z: proportionalDistance(target.z, performer, measures),
    };
    if (target.axes === "world") return V.add(base, local);
    let basis = root.rotation;
    if (target.toward || target.axes === "heading") {
      const aim = target.toward &&
        resolveFootTarget(target.toward, root, sole, state, performer, measures);
      const line = aim ? V.subtract(aim, base) : Q.rotateVector(basis, FORWARD);
      if (Math.hypot(line.x, line.z) > 0) basis = YAW(V.heading(line));
    }
    return V.add(base, Q.rotateVector(basis, local));
  }
  return undefined;
}
