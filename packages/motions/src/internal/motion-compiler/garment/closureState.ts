import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3 as V,
} from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentClosures as Closures } from "../../../garment/AutoMovieMotionGarmentClosures";
import type { IClosurePair } from "./IClosurePair";
import { buttonPassage } from "./buttonPassage";
import { closureError } from "./closureError";

/** Advance only after the entire requested change passes its contact checks. */
export function closureState(
  track: readonly IClosurePair[],
  mechanism: Closures.IMechanism,
  size: number,
  held: ReadonlySet<string>,
  travel: number,
): Closures.IState {
  const stop: number = track.at(-1)!.distance;
  const state: Closures.IState = { engaged: [...held], travel, stop, step };
  return state;

  function step(
    input: ArrayLike<number>,
    duration: number,
    command: Closures.ICommand,
  ): IAutoMovieResult<Closures.IFrame, IAutoMovieConstraintError, null> {
    if (!(duration > 0 && Number.isFinite(duration)))
      return closureError("duration", duration, "a finite positive step in seconds");
    if (input.length !== size)
      return closureError("positions", input.length, `${size} physical coordinates`);
    const positions: Float64Array = Float64Array.from(input);
    if (!positions.every(Number.isFinite))
      return closureError("positions", input, "finite world coordinates");
    function point(index: number): IAutoMovieVector3 {
      return V.create(
        positions[3 * index]!,
        positions[3 * index + 1]!,
        positions[3 * index + 2]!,
      );
    }
    function slider(at: number): IAutoMovieVector3 {
      const i: number = track.findIndex((pair) => pair.distance >= at);
      const b: IClosurePair = track[i]!;
      function middle(pair: IClosurePair): IAutoMovieVector3 {
        return V.scale(V.add(point(pair.left), point(pair.right)), 0.5);
      }
      if (at === b.distance) return middle(b);
      const a: IClosurePair = track[i - 1]!;
      const start: IAutoMovieVector3 = middle(a);
      return V.addScaled(
        start,
        V.subtract(middle(b), start),
        (at - a.distance) / (b.distance - a.distance),
      );
    }
    const active: Set<string> = new Set(held);
    let target: number = travel;
    if (command.type === "button") {
      const pair: IClosurePair | undefined = track.find(
        (item) => item.id === command.id,
      );
      if (
        mechanism.type !== "buttons" ||
        !pair ||
        command.close === held.has(pair.id)
      )
        return closureError("button", command.id, "an existing button in the opposite state");
      const centre: IAutoMovieVector3 = point(pair.right);
      const missed: "contact" | "passage" | null = buttonPassage(
        pair,
        point,
        centre,
        command,
        mechanism.radius,
      );
      if (missed === "contact")
        return closureError("contact", command, "grip on the button and support on the opening");
      if (missed === "passage")
        return closureError("passage", command, "a clear stroke through the aperture in the requested direction");
      if (command.close) active.add(pair.id);
      else active.delete(pair.id);
    } else if (command.type === "zip") {
      target = command.travel;
      if (mechanism.type !== "zipper" || !(target >= 0 && target <= stop))
        return closureError("travel", target, `slider travel between 0 and ${stop} metres`);
      if (!(V.distance(command.grip, slider(travel)) <= AutoMovieCoreFilmTolerance.SLIP &&
            V.distance(command.brace, point(track[0]!.right)) <= AutoMovieCoreFilmTolerance.SLIP))
        return closureError("contact", command, "grip at the slider and support at the lower stop");
      active.clear();
      for (const pair of track)
        if (target > 0 && pair.distance <= target) active.add(pair.id);
    }
    const reactions: Closures.IReaction[] = [];
    for (const [i, pair] of track.entries()) {
      const a: IAutoMovieVector3 = point(pair.left);
      const b: IAutoMovieVector3 = point(pair.right);
      if (mechanism.type === "zipper" &&
          (held.has(pair.id) || active.has(pair.id) ||
            (command.type === "zip" &&
              (i === 0 ||
              track[i -
              1]!.distance < Math.max(target, travel)))) &&
          !(V.distance(a, b) <= mechanism.width))
        return closureError("track", pair.id, "attached teeth within the slider width");
      if (!active.has(pair.id)) continue;
      // Müller et al., Position Based Dynamics (2007), distance constraint
      // with zero rest length. Disjoint pairs need exactly one projection.
      const correction: IAutoMovieVector3 = V.scale(
        V.subtract(b, a),
        pair.share,
      );
      const joint: IAutoMovieVector3 = V.add(a, correction);
      const impulse: IAutoMovieVector3 = V.scale(
        correction,
        pair.mass / duration,
      );
      if (
        ![joint.x, joint.y, joint.z, impulse.x, impulse.y, impulse.z].every(Number.isFinite)
      )
        return closureError("projection", pair.id, "finite reactions and particle positions");
      for (const index of [pair.left, pair.right])
        positions.set([joint.x, joint.y, joint.z], 3 * index);
      reactions.push({ id: pair.id, impulse });
    }
    const location: IAutoMovieVector3 | null = mechanism.type === "zipper"
      ? slider(target)
      : null;
    if (
      location &&
      ![location.x, location.y, location.z].every(Number.isFinite)
    )
      return closureError("slider", target, "a finite slider position");
    return {
      success: true,
      value: {
        positions,
        slider: location,
        reactions,
        next: command.type === "release"
          ? state
          : closureState(track, mechanism, size, active, target),
      },
    };
  }
}
