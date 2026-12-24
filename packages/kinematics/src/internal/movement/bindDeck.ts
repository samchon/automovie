import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMoviePhysicalProfile,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionMovementOutput as Output,
} from "@automovie/interface";
import { AutoMoviePhysicsDeck as Deck } from "@automovie/physics";

import { movementEntity } from "./movementEntity";
import { movementFinding } from "./movementFinding";
import { rigidReader } from "./rigidReader";
import { standingOnBase } from "./standingOnBase";

export function bindDeck(
  request: IAutoMovieCompilerRequest, occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementRigid>,
): Output {
  function refuse(axis: string, value: unknown, reason: string): Output {
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: null,
        errors: [movementFinding(occurrence, axis, value, reason)],
      },
    };
  }
  const { end, bodies, planes } = movement;
  const start = bodies.reduce(
    (t, body) => Math.min(t, body.start ?? NaN),
    Infinity,
  );
  const floor = planes?.[0];
  if (!floor || planes?.length !== 1 || floor.normal.x || floor.normal.z || !(floor.normal.y >
    0) ||
      floor.restitution || floor.friction || floor.resistance || movement.wind || movement.targets?.length ||
      movement.breaks || end === undefined || !(Number.isFinite(start) &&
        end > start))
    return refuse("planes", planes, "A deck needs one level backup floor and a finite shared release window.");
  const ids = new Map<string, number>();
  const rows: Deck.IBody[] = [];
  const entities: (IAutoMovieEntity | undefined)[] = [];
  const zero = { x: 0, y: 0, z: 0 };
  for (
    const [i, { model, shape, from, start: at, velocity = zero, spin = zero, fixed = false, carrier }] of
    bodies.entries()
  ) {
    if (shape.type !== "profile" || !shape.id || ids.has(shape.id) || !("position" in
      from) ||
        "type" in velocity || at === undefined || !(at < end))
      return refuse("bodies." + i, shape.type, "Supply distinct names and directly placed profiles at release.");
    ids.set(shape.id, i);
    rows.push({
      delay: at - start,
      from,
      profile: structuredClone(shape.profile) as IAutoMoviePhysicalProfile,
      velocity: carrier ? V.add(velocity, carrier) : velocity,
      spin,
      fixed,
    });
    if (model) {
      const { id, target, scope } = model;
      const product = movementEntity(request, { id, target, scope });
      if (!product.success)
        return refuse("bodies." + i + ".model", id, product.errors[0]!.reason);
      entities[i] = product.value ?? undefined;
    }
  }
  const watches = movement.watch ?? [];
  for (const watch of watches)
    if (watch.bodies.some((id) => !ids.has(id)) || (watch.type === "crossing" &&
        watch.mouths.some((m) => m.type !== "pocket" || !(m.reach > 0 && Number.isFinite(m.reach)))))
      return refuse("watch", watch.bodies, "A deck watch needs named participants and measured bed pockets.");
  const solved = Deck.solve(rows, floor.point.y, end - start);
  if (!solved.success)
    return refuse("bodies", bodies.length, solved.errors[0]!.reason);
  const history = solved.value;
  const names = [...ids.keys()];
  const readers: Moved.IBody[] = [];
  for (const [i, { frames, contacts }] of history.tracks.entries()) {
    const body = rigidReader(
      entities[i],
      bodies[i]!.start!,
      end,
      contacts.map(({ index, time }) => ({
        name: "impact:" + names[index],
        time: start + time,
      })),
      (t) => {
        const tick = Math.max(
          0,
          Math.min(frames.length - 1, (t - start) * history.rate),
        );
        const k: number = Math.floor(tick);
        const a = frames[k]!;
        const b = frames[k + 1];
        return !b || a === b || tick === k
          ? structuredClone(a)
          : {
              position: V.prepareLerp(a.position, b.position)(tick - k),
              rotation: Q.prepareSlerp(a.rotation, b.rotation)(tick - k),
            };
      },
    );
    if (!body)
      return refuse("bodies." + i, names[i], "The body's rig cannot hold its resting joints.");
    readers.push(body);
  }
  for (const watch of watches) for (const id of watch.bodies) {
    const index = ids.get(id)!;
    const frames = history.tracks[index]!.frames;
    const instants = readers[index]!.instants;
    const segment = rows[index]!.profile.segments[0]!;
    if (watch.type === "toppling") {
      const standing = standingOnBase(segment);
      if (!standing || !standing(frames[0]!))
        return refuse("watch", id, "A standing body needs a stable flat base.");
      let k: number = frames.length - 1;
      while (k > 0 && !standing(frames[k]!)) --k;
      if (k + 1 < frames.length)
        instants.push({ name: "topple:" + id, time: start + (k + 1) / history.rate });
    } else {
      const shape = segment.shapes[0]!;
      if (segment.shapes.length !== 1 || shape.kind !== "sphere")
        return refuse("watch", id, "A pocket watch needs a single ball collider.");
      const centre = (frame: Frame) => Rigid.preparePoint(frame)(
        shape.transform.position,
      );
      for (const mouth of watch.mouths) if (mouth.type === "pocket") {
        const { point, reach } = mouth;
        for (let k: number = 1; k < frames.length; ++k) {
          const p = centre(frames[k]!);
          if (p.y + shape.radius >= point.y) continue;
          if (
            centre(frames[k - 1]!).y + shape.radius >= point.y &&
            Math.hypot(p.x - point.x, p.z - point.z) <= reach
          ) {
            instants.push({
              name: "cross:" + id + ":" + mouth.id,
              time: start + k / history.rate,
            });
            break;
          }
        }
      }
    }
    instants.sort((a, b) => a.time - b.time);
  }
  return {
    type: "movement",
    occurrence,
    value: { success: true, value: { bodies: readers } },
  };
}
