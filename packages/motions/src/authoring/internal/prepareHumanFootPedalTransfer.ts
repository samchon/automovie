import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

type Placement = IAutoMovieMotionHumanFoot.IPlacement;
const SOLE: readonly IAutoMovieMotionHumanFoot.Socket[] = [
  "heel",
  "ball",
  "toe",
];

/** Prepare one raised path, replayed in reverse for the return. */
export function prepareHumanFootPedalTransfer(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  pivot: "heel" | "ankle",
  staging: IAutoMovieMotionHumanFoot.IPedalStaging,
  plate: IAutoMovieRigidTransform,
  halfDepth: number,
  toes: number,
): ITransfer {
  const entry: Placement = context.entry.feet[side];
  const plant: IAutoMovieMotionHumanEntryState.ISupport | undefined = context.entry.supports.find(({ part, kind, support: frame }): boolean =>
    part === `${side}Foot` && kind === "plant" && frame.kind === "ground",
  );
  const support = plant?.support;
  if (!context.entry.feet[side].planted || context.carrier !== undefined || plant === undefined || support?.kind !== "ground")
    throw transferRefusal("the foot needs a stationary ground plant for its transfer");
  const offsets: IAutoMovieVector3[] = SOLE.map((point): IAutoMovieVector3 =>
    prepareHumanFootOffset(context.body, side, point)(toes),
  );
  const heel: IAutoMovieVector3 = offsets[0]!;
  const ball: IAutoMovieVector3 = offsets[1]!;
  const floor: number = support.height ?? 0;
  if (offsets.some((point): boolean => Math.abs(height(entry, point) - floor) > HUMAN_FOOT_BEARING))
    throw transferRefusal("the entry sole needs to lie flat on the ground");
  const rest: Placement = staging.at ?? placeRest();
  if (pivot === "heel" && Math.abs(height(rest, heel) - floor) > AutoMovieEngineFilmTolerance.RIGID)
    throw transferRefusal("the staged heel needs to sit on the ground");
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(entry.ankle, rest.ankle)(
    0.5,
  );
  const apex: Placement = {
    ankle: { ...center, y: center.y + staging.clearance },
    rotation: AutoMovieEngineQuaternion.prepareSlerp(entry.rotation, rest.rotation)(
      0.5,
    ),
  };
  return { entry, rest, apex, support, plant, admit };

  /** Port the upright piano's fixed-heel placement from AutoMovie e94d14e35, handling/internal/pianoPedal.ts. */
  function placeRest(): Placement {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ball, heel);
    const radius: number = Math.hypot(span.y, span.z);
    const lift: number = plate.position.y - floor;
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      plate.rotation,
      { x: 0, y: 1, z: 0 },
    );
    if (pivot !== "heel" || normal.y <= 0 ||
        Math.hypot(normal.x, normal.z) * halfDepth > AutoMovieEngineFilmTolerance.REFINEMENT ||
        !(lift > 0 && lift < radius && span.z > 0))
      throw transferRefusal("the plate needs a level release above the heel within the ball's rocker arc, or an explicit released foot placement");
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
  function admit(displayed: IAutoMovieRigidTransform, target?: Placement): void {
    const placement: Placement = {
      ankle: displayed.position,
      rotation: displayed.rotation,
    };
    if (offsets.some((point): boolean => height(placement, point) < floor - AutoMovieEngineFilmTolerance.RIGID) ||
        (target !== undefined && AutoMovieEngineVector3.distance(placement.ankle, target.ankle) > AutoMovieEngineFilmTolerance.RIGID))
      throw transferRefusal("the displayed foot cannot reach the transfer keys while clearing the ground");
  }
}

/** Read a sole socket's world height. */
function height({ ankle, rotation }: Placement, point: IAutoMovieVector3): number {
  return ankle.y + AutoMovieEngineQuaternion.rotateVector(rotation, point).y;
}

/** Diagnose an entry, plate or transfer pose the leg cannot use. */
function transferRefusal(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "staging",
    value: "pedal transfer",
    reason,
    fix: "stage a flat foot by a reachable pedal and give the transfer room above the ground",
  });
}

/** The three placements shared by both directions of the raised transfer. */
interface ITransfer {
  entry: Placement;
  rest: Placement;
  apex: Placement;
  support: IAutoMovieMotionHumanContactWindowGround;
  plant: IAutoMovieMotionHumanEntryState.ISupport;
  admit(displayed: IAutoMovieRigidTransform, target?: Placement): void;
}
