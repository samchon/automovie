import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionMovementClothClosure as Closure,
  IAutoMovieConstraintError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { gripFrame } from "../../human-custody/gripFrame";
import { rigsOf } from "../../performance/retainedRigs";
import type { IGarmentBranch } from "./IGarmentBranch";
import type { IGarmentKey } from "./IGarmentKey";
import { closureError } from "./closureError";
import type { ICommand, IState } from "./contracts";
import { prepareGarmentClosures } from "./prepareGarmentClosures";
import type { replayBranch } from "./replayBranch";
import { replayClosures } from "./replayClosures";

/**
 * Work the closures of a garment and check every contact on the displayed keys.
 *
 * The solver of a worn garment holds a shut pair one cloth thickness apart, so its keys
 * are shown as solved. On any other cloth the engaged pairs are projected onto each
 * other. A release drops contacts only.
 */
export function closeGarment(
  reader: Reader,
  movement: Pick<Closure, "strokes" | "sites" | "performer" | "mechanism">,
  topology: IAutoMovieGarmentTopology,
  declared: readonly IAutoMovieGarmentClosure[],
  initial: readonly IGarmentKey[],
  source?: Parameters<typeof replayBranch>[0],
): IAutoMovieResult<IGarmentBranch, IAutoMovieConstraintError, null> {
  const { strokes, performer, mechanism } = movement;
  const sites: IAutoMovieGarmentClosure[] = [];
  for (const site of movement.sites) {
    const item = typeof site === "string"
      ? declared.find((row) => row.id === site)
      : site;
    if (!item)
      return closureError("sites", site, "a retained closure on the selected layer");
    sites.push(item);
  }
  const worn = source?.input.worn;
  const bound = prepareGarmentClosures(
    topology,
    sites,
    mechanism,
    worn?.fastened,
  );
  if (!bound.success) return bound;
  if (!strokes.length || strokes.some((stroke, i) => (i > 0 && stroke.start < strokes[i - 1]!.end) ||
      (stroke.type !== "release" && stroke.grip === stroke.brace)))
    return closureError("strokes", performer, "ordered nonoverlapping strokes with distinct hands");
  const replay = source &&
    replayClosures(source, bound.value, movement, initial);
  if (replay && !replay.success) return replay;
  const { keys, solved } = replay?.value ?? { keys: initial, solved: null };
  const rigs = rigsOf(reader);
  function hands(filmSecond: number) {
    const sample = reader.read({ filmSecond });
    const actor = sample.value?.performers.find((row) => row.id === performer);
    return (side: AutoMovieHumanSide): Vector | undefined => {
      if (!actor) return undefined;
      const name: string = side === "left" ? "gripLeft" : "gripRight";
      return actor.frames.find((f) => f.type === "site" && f.path.length === 1 && f.path[0] === name)?.world.translation
        ?? (rigs && gripFrame(rigs, actor, side)?.position);
    };
  }
  let state: IState = bound.value;
  let next: IState | undefined;
  let index: number = 0;
  let origin: number = 0;
  const frames: IGarmentKey[] = [];
  for (const [i, key] of keys.entries()) {
    const { time, positions } = key;
    const dt: number = i
      ? time - keys[i - 1]!.time
      : strokes[0]!.end - strokes[0]!.start;
    const stroke = strokes[index];
    if (stroke?.type === "button" && time === stroke.end && next) {
      state = next;
      next = undefined;
    }
    let command: ICommand = { type: "release" };
    if (stroke?.type === "zip" && time > stroke.start && time <= stroke.end) {
      const previous = keys[i - 1]!;
      const contact = hands(previous.time);
      const grip = contact(stroke.grip);
      const brace = contact(stroke.brace);
      if (!grip || !brace)
        return closureError("contact", previous.time, "both displayed grip sockets");
      if (previous.time === stroke.start) origin = state.travel;
      const u: number = (time - stroke.start) / (stroke.end - stroke.start);
      const travel: number = time === stroke.end
        ? stroke.travel
        : origin + (stroke.travel - origin) * u;
      command =
        { type: "zip", travel, grip, brace, entry: frames[i - 1]!.positions };
    }
    const current = state.step(positions, dt, command);
    if (!current.success) return current;
    const projected = worn ? positions : current.value.positions;
    state = current.value.next;
    if (stroke?.type === "zip" && time === stroke.end) {
      const end = hands(time)(stroke.grip);
      if (
        !end ||
        !current.value.slider ||
        !(V.distance(end, current.value.slider) <=
        Film.FILM_SLIP)
      )
        return closureError("contact", time, "the grip at the slider's destination");
    }
    if (stroke && time === stroke.end) ++index;
    const start = strokes[index];
    if (start?.type === "button" && time === start.start) {
      const contact = hands(time);
      const grip = contact(start.grip);
      const brace = contact(start.brace);
      const end = hands(start.end)(start.grip);
      if (!grip || !brace || !end || !start.aperture)
        return closureError("contact", start.id, "two grip sockets, the stroke endpoint and a measured aperture");
      const button: ICommand = {
        type: "button",
        id: start.id,
        close: start.close,
        grip,
        brace,
        end,
        aperture: start.aperture,
      };
      const strokeResult = state.step(projected, start.end - time, button);
      if (!strokeResult.success) return strokeResult;
      next = strokeResult.value.next;
    }
    frames.push({ ...key, positions: Array.from(projected) });
  }
  return { success: true, value: { keys: frames, solved } };
}
