import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { add as addVector3 } from "../vectors/vector3/add";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
import { applyXpbdPositionPair } from "../xpbd-dynamics/applyXpbdPositionPair";

/**
 * A contact pair's row along a direction: its generalised inverse mass and the
 * move of both bodies by a multiplier, through their trees where they have one
 * (`respondXpbdArticulation`, Kokkevis 2004; Featherstone 2008, section 7.5,
 * both impulses acting together so a contact within one tree reads its own
 * coupling) and as rigid bodies otherwise.
 * @param trees The pass's articulated response; each body alone when absent.
 * @param first The first body.
 * @param second The second body.
 * @param direction The row's unit world direction, pushing the first body.
 * @param armA The first body's world arm to the contact point, metres.
 * @param armB The second body's world arm to the contact point, metres.
 * @returns The row at the trees' axes as they are held when it is read.
 */
export function preparePairXpbdContactRow(
  trees: AutoMovieEngineXpbdWorld.IArticulationResponder | undefined,
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody,
  direction: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): () => IAutoMovieXpbdContactRow {
  const onFirst: AutoMovieEngineXpbdWorld.IPointImpulse = {
    body: first,
    point: addVector3(first.center, armA),
    direction,
  };
  const onSecond: AutoMovieEngineXpbdWorld.IPointImpulse = {
    body: second,
    point: addVector3(second.center, armB),
    direction: scaleVector3(direction, -1),
  };
  return () => {
    const jointed: readonly boolean[] = [
      trees?.has(first) === true,
      trees?.has(second) === true,
    ];
    const impulses: AutoMovieEngineXpbdWorld.IPointImpulse[] = [];
    if (jointed[0]) impulses.push(onFirst);
    if (jointed[1]) impulses.push(onSecond);
    const response: AutoMovieEngineXpbdWorld.IPointResponse | null =
      impulses.length === 0 ? null : trees!.respond(impulses);

    // A body no tree answers for moves rigidly, as it did alone.
    const tree: boolean = response !== null;
    const rigidFirst: boolean = !(tree && jointed[0]);
    const rigidSecond: boolean = !(tree && jointed[1]);
    return {
      weight:
        (response?.weight ?? 0) +
        (rigidFirst
          ? readXpbdConstraintWeight(first, direction, armA)
          : 0) +
        (rigidSecond
          ? readXpbdConstraintWeight(second, direction, armB)
          : 0),
      limit: (scale: number): boolean => response?.limit(scale) === true,
      apply: (scale: number): void => {
        response?.apply(scale);
        const p: IAutoMovieVector3 = scaleVector3(
          direction,
          scale,
        );
        if (rigidFirst) applyXpbdPositionPair(first, null, p, armA, armA);
        if (rigidSecond)
          applyXpbdPositionPair(
            second,
            null,
            scaleVector3(p, -1),
            armB,
            armB,
          );
      },
    };
  };
}
