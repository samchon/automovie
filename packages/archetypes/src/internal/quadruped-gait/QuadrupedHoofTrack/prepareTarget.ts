import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../../animals/AutoMovieArchetypeQuadrupedFooting";
import * as QuadrupedSwingChord from "../QuadrupedSwingChord";

import type { Anchor } from "./Anchor";
import type { Target } from "./Target";
import type { Aim } from "./Aim";
import type { IWorldAnchor } from "./IWorldAnchor";

/** Prepare the local aim of a planted hoof or its swing to the next anchor. */
export function prepareTarget(
  from: Anchor,
  to: Anchor | undefined,
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
): Target {
  if (from.kind === "uncovered") return unavailable(from.refusal);
  if (to?.kind === "uncovered") return unavailable(to.refusal);
  if (from.kind === "straight") {
    const planted: number = from.local + from.travel / 2;
    if (to?.kind !== "straight")
      return (state: AutoMovieArchetypeTrajectory.IState): Aim => ({
        z: planted - (state.progress - from.progress),
      });
    const lifting: number = from.progress + from.local + from.travel / 2;
    const landing: number = to.progress + to.local + to.travel / 2;
    const groundTravel: number = landing - lifting;
    const localStart: number = from.local - from.travel / 2;
    const localTravel: number =
      to.local + to.travel / 2 - from.local + from.travel / 2;
    return (
      state: AutoMovieArchetypeTrajectory.IState,
      amount: number,
      share: number = QuadrupedSwingChord.weight(amount),
    ): Aim => ({
      z: QuadrupedSwingChord.blend(
        lifting + groundTravel * amount - state.progress,
        localStart + localTravel * amount,
        share,
      ),
    });
  }

  const next: IWorldAnchor | undefined = to?.kind === "world"
    ? to
    : undefined;
  const path: ReturnType<typeof QuadrupedSwingChord.prepareCarried> | undefined =
    next === undefined
      ? undefined
      : QuadrupedSwingChord.prepareCarried(
          from.point,
          from.released,
          next.point,
          next.landed,
        );
  const turned: ((amount: number) => IAutoMovieQuaternion) | undefined =
    next === undefined
      ? undefined
      : AutoMovieEngineQuaternion.prepareSlerp(from.rotation, next.rotation);
  const fromNormal: IAutoMovieVector3 | undefined = from.ground?.normal;
  const toNormal: IAutoMovieVector3 | undefined = next?.ground?.normal;
  const normalAt: ((amount: number) => IAutoMovieVector3) | undefined =
    fromNormal === undefined || toNormal === undefined
      ? undefined
      : AutoMovieEngineVector3.prepareLerp(fromNormal, toNormal);
  return (state: AutoMovieArchetypeTrajectory.IState, amount: number, share?: number): Aim => {
    const chord: IAutoMovieVector3 = path?.(state.placement, amount, share) ?? from.point;
    // Crests between footholds use the actual height at the moving hoof.
    const beneath: AutoMovieArchetypeQuadrupedFooting.ILanding | undefined =
      path === undefined || footing === undefined
        ? undefined
        : covered(footing, chord, from.landed.rotation);
    const raised: boolean = beneath !== undefined && beneath.point.y > chord.y;
    const world: IAutoMovieVector3 = raised
      ? { ...chord, y: beneath!.point.y }
      : chord;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      state.placement.rotation,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(world, state.placement.translation),
    );
    const normal: IAutoMovieVector3 =
      fromNormal === undefined
        ? UP
        : raised
          ? beneath!.normal
          : normalAt === undefined
            ? fromNormal
            : AutoMovieEngineVector3.normalize(normalAt(amount));
    const localNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      normal,
    );
    return {
      x: local.x,
      z: local.z,
      orientation: AutoMovieEngineQuaternion.multiply(inverse, turned?.(amount) ?? from.rotation),
      ...(fromNormal === undefined && localNormal.y === 1
        ? {}
        : { surface: { point: local, normal: localNormal } }),
    };
  };
}

function unavailable(refusal: AutoMovieArchetypeRefusal): Target {
  return (): never => {
    throw refusal;
  };
}

/*
 * The authored surface under a point, or none where no plane covers it.
 */
function covered(
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): AutoMovieArchetypeQuadrupedFooting.ILanding | undefined {
  try {
    return footing.landing(point, rotation);
  } catch (error) {
    if (error instanceof AutoMovieArchetypeRefusal) return undefined;
    throw error;
  }
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
