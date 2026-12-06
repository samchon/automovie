import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { ZERO } from "../vectors/vector3/ZERO";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
import { displaceXpbdBody } from "../xpbd-dynamics/displaceXpbdBody";

/**
 * A patch's torsional row: a unit moment about the normal on the first body
 * and its opposite on the second. A jointed body takes it through its tree
 * as a couple, two opposite unit impulses half a metre either side of the
 * patch's centroid across the normal, whose spatial impulse is exactly that
 * moment (`respondXpbdArticulation`, which sums the impulses on one tree);
 * a body no tree answers for turns rigidly by `I^-1` of the moment. The row
 * is read at the trees' axes as they are held then.
 */
export function prepareTwistRow(
  trees: AutoMovieEngineXpbdWorld.IArticulationResponder | undefined,
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody,
  normal: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): () => IAutoMovieXpbdContactRow {
  const seed: IAutoMovieVector3 =
    Math.abs(normal.x) <= Math.abs(normal.y) &&
    Math.abs(normal.x) <= Math.abs(normal.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(normal.y) <= Math.abs(normal.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  // (lever, push, normal) is right-handed, so the couple's moment is
  // 2 (lever / 2) x push = normal.
  const lever: IAutoMovieVector3 = normalizeVector3(
    crossVector3(seed, normal),
  );
  const push: IAutoMovieVector3 = crossVector3(normal, lever);
  function couple(
    body: AutoMovieEngineXpbdBody,
    arm: IAutoMovieVector3,
    sign: number,
  ): AutoMovieEngineXpbdWorld.IPointImpulse[] {
    return [0.5, -0.5].map((side) => ({
      body,
      point: addVector3(
        addVector3(body.center, arm),
        scaleVector3(lever, side),
      ),
      direction: scaleVector3(push, sign * Math.sign(side)),
    }));
  }
  const onFirst: readonly AutoMovieEngineXpbdWorld.IPointImpulse[] = couple(
    first,
    armA,
    1,
  );
  const onSecond: readonly AutoMovieEngineXpbdWorld.IPointImpulse[] = couple(
    second,
    armB,
    -1,
  );
  return () => {
    const impulses: AutoMovieEngineXpbdWorld.IPointImpulse[] = [];
    if (trees?.has(first) === true) impulses.push(...onFirst);
    if (trees?.has(second) === true) impulses.push(...onSecond);
    const response: AutoMovieEngineXpbdWorld.IPointResponse | null =
      impulses.length === 0 ? null : trees!.respond(impulses);

    // A body no tree answers for turns rigidly, as it does alone.
    const rigidFirst: boolean = response === null || trees?.has(first) !== true;
    const rigidSecond: boolean =
      response === null || trees?.has(second) !== true;
    return {
      weight:
        (response?.weight ?? 0) +
        (rigidFirst ? readXpbdConstraintWeight(first, normal) : 0) +
        (rigidSecond ? readXpbdConstraintWeight(second, normal) : 0),
      limit: (scale: number): boolean => response?.limit(scale) === true,
      apply: (scale: number): void => {
        response?.apply(scale);
        const moment: IAutoMovieVector3 = scaleVector3(
          normal,
          scale,
        );
        if (rigidFirst)
          displaceXpbdBody(
            first,
            ZERO,
            first.frozenInverseInertia(moment),
          );
        if (rigidSecond)
          displaceXpbdBody(
            second,
            ZERO,
            second.frozenInverseInertia(
              scaleVector3(moment, -1),
            ),
          );
      },
    };
  };
}
