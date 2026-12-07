import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseFolded } from "../equine-body-placement/IEquineBodyPoseFolded";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { partEquineModel } from "../equine-body-placement/partEquineModel";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { radiusEquineBar } from "../equine-body-placement/radiusEquineBar";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { EQUINE_LIBERTY_CONSTANTS_SETTLE } from "./EQUINE_LIBERTY_CONSTANTS_SETTLE";
import { dropEquineLibertyRows } from "./dropEquineLibertyRows";
import { segmentsEquineLibertyRows } from "./segmentsEquineLibertyRows";

/**
 * A hind leg tucked under a sit, folded from its chain at the start: the hock
 * on the floor under the hip, the stifle where the femur from the hip meets
 * the tibia from the hock ahead of them (two circles, closed form), the
 * cannon and pastern lying forward along the floor. Each bar's wanted
 * direction in the trunk's frame becomes the turns that carry the start
 * chain's bars onto it, so the joints land where the geometry puts them.
 */
export function tuckedEquineLibertyRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  standing: AutoMovieArchetype<Id, D>,
  start: IEquineStanceRowsState,
  trunk: AutoMovieArchetypeFrame.IMotion,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  forward: IAutoMovieVector3,
  floor: number,
): IEquineBodyPoseFolded {
  const lengths: readonly number[] = segmentsEquineLibertyRows(
    body.chains[limb],
  );
  const hip: IAutoMovieVector3 = pointEquineBodyPose(
    trunk,
    body.chains[limb][0]!,
  );
  const bars: readonly IAutoMovieModelPart[] =
    AutoMovieArchetypeQuadrupedBody.BONES[limb].map(
      (id: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieModelPart =>
        partEquineModel(standing, id),
    );

  // The stifle over a hock at a height: the upper intersection of the femur's circle about the hip and the tibia's about the hock.
  function stifleAt(height: number): IAutoMovieVector3 {
    const rise: number = hip.y - height;
    const up: number =
      (lengths[1]! ** 2 - lengths[0]! ** 2 + rise * rise) / (2 * rise);
    const ahead: number = Math.sqrt(Math.max(0, lengths[1]! ** 2 - up * up));
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.addScaled({ ...hip, y: height }, forward, ahead),
      { x: 0, y: up, z: 0 },
    );
  }

  // The hock rests where the lowest of the bars meeting there touches the floor: the level cannon and pastern by their radii, the sloping tibia by its own drop; `SETTLE` closed-form corrections settle the tibia's slope, each moving the hock by the change of its drop.
  const level: number =
    floor + Math.max(radiusEquineBar(bars[2]!), radiusEquineBar(bars[3]!));
  let height: number = level;
  for (let pass: number = 0; pass < EQUINE_LIBERTY_CONSTANTS_SETTLE; pass++) {
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        { ...hip, y: height },
        stifleAt(height),
      ),
    );
    height = Math.max(level, floor + dropEquineLibertyRows(bars[1]!, slope));
  }
  const hock: IAutoMovieVector3 = { ...hip, y: height };
  const stifle: IAutoMovieVector3 = stifleAt(height);
  const wanted: readonly IAutoMovieVector3[] = [
    AutoMovieEngineVector3.subtract(stifle, hip),
    AutoMovieEngineVector3.subtract(hock, stifle),
    forward,
    forward,
  ];

  // In the trunk's frame each bar's sagittal angle from straight down, positive forward; a turn swings the distal end back.
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    trunk.rotation,
  );
  function angle(v: IAutoMovieVector3): number {
    return Math.atan2(v.z, -v.y);
  }
  const chain: readonly IAutoMovieVector3[] = body.chain(limb, start.trunk, {
    kind: "placed",
    anchor: start.anchors[limb],
    fold: 0,
  });
  const turns: number[] = [];
  let applied: number = 0;
  for (let k: number = 0; k < 4; k++) {
    const from: number = angle(
      AutoMovieEngineVector3.subtract(chain[k + 1]!, chain[k]!),
    );
    const to: number = angle(
      AutoMovieEngineQuaternion.rotateVector(inverse, wanted[k]!),
    );
    const turn: number = ((from - to) * 180) / Math.PI - applied;
    turns.push(turn);
    applied += turn;
  }
  return {
    kind: "folded",
    chain,
    turns: [turns[0]!, turns[1]!, turns[2]!, turns[3]!],
  };
}
