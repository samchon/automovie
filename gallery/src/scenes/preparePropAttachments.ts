import { Quaternion, Vector3 } from "three";

import type { SceneTrack } from "./SceneTrack";

/**
 * Compose offsets after the skeleton update, as in ozz 744eb9d9
 * sample_attach.cc and Godot 7c97c297 BoneAttachment3D. Keep a separate
 * bracket on either side of a closure or release inside a packed step.
 */
export function preparePropAttachments(
  track: SceneTrack.ITrack,
  offsets: readonly number[],
  stride: number,
  scale: number,
  read: (offset: number, into: SceneTrack.ITransform) => void,
) {
  const rows = new Map<number, ISpan[]>();
  for (const span of track.attachments ?? []) {
    const index: number = track.orders[span.figure]!.indexOf(span.bone);
    if (index === -1) throw new Error(`Missing attachment bone ${span.bone}`);
    const offset: number = offsets[span.group]!;
    const list: ISpan[] = rows.get(offset) ?? [];
    list.push({ ...span, carrier: offsets[span.figure]! + index * stride });
    rows.set(offset, list);
  }
  const { values, fps, duration, frames } = track;
  const left = { position: new Vector3(), rotation: new Quaternion() };
  const right = { position: new Vector3(), rotation: new Quaternion() };
  const parent = { position: new Vector3(), rotation: new Quaternion() };
  const width: number = values.length / frames;
  function key(offset: number, to: typeof left): void {
    to.position.fromArray(values, offset).divideScalar(scale);
    to.rotation.fromArray(values, offset + 3).normalize();
  }
  function canonical(span: ISpan): void {
    if (!span.reflected) return;
    // Reflection conjugates a rotation. Its quaternion vector is axial.
    const { position: p, rotation: q } = parent;
    p.set(p.z, p.y, p.x);
    q.set(-q.z, -q.y, -q.x, q.w);
  }
  function local(frame: number, offset: number, span: ISpan, to: typeof left): void {
    key(frame + offset, to);
    key(frame + span.carrier, parent);
    canonical(span);
    parent.rotation.invert();
    to.position.sub(parent.position).applyQuaternion(parent.rotation);
    to.rotation.premultiply(parent.rotation);
  }
  function copy(source: SceneTrack.ITransform, to: typeof left): void {
    to.position.copy(source.position);
    to.rotation.copy(source.rotation);
  }
  function blend(t: number): void {
    left.position.lerp(right.position, t);
    left.rotation.slerp(right.rotation, t);
  }
  function place(offset: number, seconds: number, a: number, b: number, into: SceneTrack.ITransform): boolean {
    const list = rows.get(offset);
    if (list === undefined) return false;
    const start: number = a / width / fps;
    const end: number = b / width === frames - 1 && duration !== undefined ? duration : b / width / fps;
    let before: ISpan | undefined;
    let after: ISpan | undefined;
    for (const span of list) {
      if (span.end <= seconds) before = span;
      else {
        after = span;
        break;
      }
    }
    if (after && seconds >= after.start) {
      if (after.final === undefined) copy(after.local, left);
      else {
        if (start <= after.start) copy(after.local, left);
        else local(a, offset, after, left);
        if (end >= after.end) copy(after.final, right);
        else local(b, offset, after, right);
        const low: number = Math.max(start, after.start);
        blend((seconds - low) / (Math.min(end, after.end) - low));
      }
      read(after.carrier, parent);
      canonical(after);
      left.position.applyQuaternion(parent.rotation).add(parent.position);
      left.rotation.premultiply(parent.rotation);
    } else {
      const low: number = Math.max(start, before?.end ?? start);
      const high: number = Math.min(end, after?.start ?? end);
      if (low === start && high === end) return false;
      if (before && low > start) copy(before.released, left);
      else key(a + offset, left);
      if (after && high < end) copy(after.closed, right);
      else key(b + offset, right);
      blend((seconds - low) / (high - low));
    }
    const { x, y, z } = left.position;
    into.position.x = x;
    into.position.y = y;
    into.position.z = z;
    into.rotation.x = left.rotation.x;
    into.rotation.y = left.rotation.y;
    into.rotation.z = left.rotation.z;
    into.rotation.w = left.rotation.w;
    return true;
  }
  // A prop's world chord has the carrier's remainder plus that of R(t)d(t).
  // Restrict the former quadratically to the actual custody subinterval.
  function sweep(
    frame: number, visit: SceneTrack.VisitArc, padding: Float64Array,
    angle: (index: number) => number,
    sample: (frame: number, index: number, t: number) => SceneTrack.ITransform,
  ): void {
    const start: number = frame / fps;
    const end: number = frame + 1 === frames - 1 && duration !== undefined ? duration : (frame + 1) / fps;
    for (const [offset, spans] of rows) for (const span of spans) {
      const low: number = Math.max(start, span.start);
      const high: number = Math.min(end, span.end);
      if (low >= high) continue;
      const index: number = span.carrier / stride;
      const share: number = (high - low) / (end - start);
      const turn: number = angle(index) * share;
      if (span.final === undefined || start <= span.start) copy(span.local, left);
      else local(frame * width, offset, span, left);
      if (span.final === undefined) copy(span.local, right);
      else if (end >= span.end) copy(span.final, right);
      else local((frame + 1) * width, offset, span, right);
      // Visitors may read the playback cursor and overwrite its scratch.
      const first = left.position.clone();
      const last = right.position.clone();
      const point = new Vector3();
      const radius: number = Math.max(first.length(), last.length());
      const error: number = padding[index]! * share * share +
        turn * (turn * radius + 2 * first.distanceTo(last)) / 8;
      const pieces: number = Math.max(1, Math.ceil(Math.sqrt(2 * scale * error)));
      // The bounds visitor converts display points to world space.
      function emit(position: SceneTrack.ITransform["position"], extra: number): void {
        point.copy(position);
        if (span.reflected) point.set(point.z, point.y, point.x);
        visit(point, extra);
      }
      if (low === span.start) emit(span.closed.position, 0);
      if (high === span.end) emit(span.released.position, 0);
      for (let i: number = 0; i <= pieces; ++i) {
        const t: number = i / pieces;
        copy(sample(frame, index, (low - start) / (end - start) + t * share), parent);
        canonical(span);
        point.lerpVectors(first, last, t).applyQuaternion(parent.rotation).add(parent.position);
        emit(point, error / (pieces * pieces));
      }
    }
  }
  return { place, sweep };
}

interface ISpan extends SceneTrack.IAttachment {
  carrier: number;
}
