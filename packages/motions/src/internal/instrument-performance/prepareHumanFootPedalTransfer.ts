import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { HUMAN_FOOT_PEDAL_SOLE } from "./HUMAN_FOOT_PEDAL_SOLE";
import type { IHumanFootPedalTransfer } from "./IHumanFootPedalTransfer";
import { readHumanFootSocketHeight } from "./readHumanFootSocketHeight";
import { refuseHumanFootPedalTransfer } from "./refuseHumanFootPedalTransfer";

/** Prepare one raised path, replayed in reverse for the return. */
export function prepareHumanFootPedalTransfer(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  pivot: "heel" | "ankle",
  staging: IAutoMovieMotionHumanFoot.IPedalStaging,
  plate: IAutoMovieRigidTransform,
  halfDepth: number,
  toes: number,
): IHumanFootPedalTransfer {
  const entry: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet[side];
  const plant: IAutoMovieMotionHumanEntryState.ISupport | undefined = context.entry.supports.find(({ part, kind, support: frame }): boolean =>
    part === `${side}Foot` && kind === "plant" && frame.kind === "ground",
  );
  const support = plant?.support;
  if (!context.entry.feet[side].planted || context.carrier !== undefined || plant === undefined || support?.kind !== "ground")
    throw refuseHumanFootPedalTransfer("the foot needs a stationary ground plant for its transfer");
  const offsets: IAutoMovieVector3[] = HUMAN_FOOT_PEDAL_SOLE.map(
    (point): IAutoMovieVector3 =>
      prepareHumanFootOffset(context.body, side, point)(toes),
  );
  const heel: IAutoMovieVector3 = offsets[0]!;
  const ball: IAutoMovieVector3 = offsets[1]!;
  const floor: number = support.height ?? 0;
  if (offsets.some((point): boolean => Math.abs(readHumanFootSocketHeight(entry, point) - floor) > HUMAN_FOOT_BEARING))
    throw refuseHumanFootPedalTransfer("the entry sole needs to lie flat on the ground");
  const rest: IAutoMovieMotionHumanFoot.IPlacement = staging.at ?? placeRest();
  if (pivot === "heel" && Math.abs(readHumanFootSocketHeight(rest, heel) - floor) > AutoMovieEngineFilmTolerance.RIGID)
    throw refuseHumanFootPedalTransfer("the staged heel needs to sit on the ground");
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(entry.ankle, rest.ankle)(
    0.5,
  );
  const apex: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { ...center, y: center.y + staging.clearance },
    rotation: AutoMovieEngineQuaternion.prepareSlerp(entry.rotation, rest.rotation)(
      0.5,
    ),
  };
  return { entry, rest, apex, support, plant, admit };

  /** Port the upright piano's fixed-heel placement from AutoMovie e94d14e35, handling/internal/pianoPedal.ts. */
  function placeRest(): IAutoMovieMotionHumanFoot.IPlacement {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ball, heel);
    const radius: number = Math.hypot(span.y, span.z);
    const lift: number = plate.position.y - floor;
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      plate.rotation,
      { x: 0, y: 1, z: 0 },
    );
    if (pivot !== "heel" || normal.y <= 0 ||
        Math.hypot(normal.x, normal.z) * halfDepth > AutoMovieEngineFilmTolerance.REFINEMENT ||
        lift <= 0 || radius <= lift || span.z <= 0)
      throw refuseHumanFootPedalTransfer("the plate needs a level release above the heel within the ball's rocker arc, or an explicit released foot placement");
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      plate.rotation,
      { x: 0, y: 0, z: -1 },
    );
    const heading: number = Math.atan2(forward.x, forward.z) * 180 / Math.PI;
    const pitch: number = (Math.asin(lift / radius) - Math.atan2(span.y, span.z)) * 180 / Math.PI;
    const rotation = HumanFootRotation(heading, pitch);
    const rim: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      plate.position,
      forward,
      Math.min(HUMAN_FOOT_BEARING, halfDepth / 2) - halfDepth,
    );
    return {
      ankle: AutoMovieEngineVector3.subtract(
        rim,
        AutoMovieEngineQuaternion.rotateVector(rotation, ball),
      ),
      rotation,
    };
  }

  /** Check the displayed sole during the transfer. */
  function admit(displayed: IAutoMovieRigidTransform, target?: IAutoMovieMotionHumanFoot.IPlacement): void {
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: displayed.position,
      rotation: displayed.rotation,
    };
    if (offsets.some((point): boolean => readHumanFootSocketHeight(placement, point) < floor - AutoMovieEngineFilmTolerance.RIGID) ||
        (target !== undefined && AutoMovieEngineVector3.distance(placement.ankle, target.ankle) > AutoMovieEngineFilmTolerance.RIGID))
      throw refuseHumanFootPedalTransfer("the displayed foot cannot reach the transfer keys while clearing the ground");
  }
}
