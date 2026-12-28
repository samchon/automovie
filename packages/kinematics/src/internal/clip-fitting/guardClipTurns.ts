import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";
import type { IClipLink } from "./IClipLink";
import { addClipSeconds } from "./addClipSeconds";
import { boundClipTurns } from "./boundClipTurns";
import { constantClipTrack } from "./constantClipTrack";
import { findClipNeighbours } from "./findClipNeighbours";
import { measureClipTurning } from "./measureClipTurning";
import { wantClipAttitudes } from "./wantClipAttitudes";

/**
 * Check each continuous piece after all contact seconds are known. Even
 * adjacent keys need a check. Recompute the rates after subdivision and
 * keep the same check for any wider interval proposed during reduction.
 */
export function guardClipTurns(
  initial: readonly IClipFrame[], read: ClipFrameReader, joint: IClipJoint, links: readonly IClipLink[],
  compared: IClipFrame, axes: IAutoMovieQuaternion, repeat: boolean, angle: number,
) {
  const path: IClipLink[] = [];
  const cuts = new Set<number>();
  for (let i = joint.sources[1]; i >= 0; i = links[i]!.parent) {
    const link = links[i]!;
    for (const track of [link.rotation, link.scale]) {
      if (track?.interpolation !== "step") continue;
      for (const t of track.times) cuts.add(t);
    }
    if (link.rotation && !constantClipTrack(link.rotation)) path.push(link);
  }
  if (!path.some(({ rotation }) => rotation?.interpolation !== "step"))
    return { frames: initial, unresolved: false, fits: undefined };
  if (joint.share < 1) return { frames: initial, unresolved: true, fits: undefined };
  const radians = M.radians(angle);
  let frames = initial;
  let unresolved = false;
  let remaining = 4096 + frames.length;
  for (;;) {
    const turns = wantClipAttitudes(joint, frames, compared, axes);
    const speeds = frames.map((_, i) =>
      measureClipTurning((j) => turns[j]!, i, findClipNeighbours(frames, i, repeat)));
    const pieces = frames.slice(1).map((frame, i) => {
      const before = frames[i]!;
      if (before.jumps && cuts.has(frame.time)) {
        const incoming = read(frame.time, false, before.time);
        const turn = wantClipAttitudes(joint, [incoming], compared, axes)[0]!;
        if (Q.angle(turn, turns[i + 1]!) > 0) return undefined;
      }
      return boundClipTurns(path, axes, before, frame.time, turns[i]!);
    });
    const fits = (from: number, to: number, i: number): boolean => {
      const source = pieces[i];
      if (!source) return true;
      // A half-turn tie depends on the sign chosen for the preceding
      // retained key. Split it instead of guessing that sign in isolation.
      if (Q.dot(turns[from]!, turns[to]!) === 0) return false;
      const begin = frames[from]!.time;
      const span = frames[to]!.time - begin;
      const accepted = source(turns[from]!, turns[to]!, speeds[from]!, speeds[to]!, span,
        (frames[i]!.time - begin) / span, (frames[i + 1]!.time - begin) / span, radians);
      if (accepted === undefined) unresolved = true;
      return accepted ?? to === from + 1;
    };
    const added: number[] = [];
    for (let i = 0; i < pieces.length; ++i) {
      if (fits(i, i + 1, i)) continue;
      const a = frames[i]!.time;
      const b = frames[i + 1]!.time;
      const middle = a + (b - a) / 2;
      // A failed enclosure is never a successful fit. At a singularity
      // or exhaustion return the best available samples with a finding.
      if (middle <= a || middle >= b || remaining <= 0) unresolved = true;
      else {
        --remaining;
        added.push(middle);
      }
    }
    if (added.length === 0) return { frames, unresolved, fits };
    frames = addClipSeconds(read, frames, added);
  }
}
