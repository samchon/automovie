import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { prepareHumanColliderMinima } from "../collider-placement/bounds/prepareHumanColliderMinima";
import { prepareHumanFootEdge } from "../../posture/internal/prepareHumanFootEdge";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Split wheel support where the ankle rolls over the forefoot edge. */
export function edgeGymnasticsWheelFeet(
  body: IAutoMovieMotionHumanBody,
  contacts: readonly IAutoMovieMotionHumanContactWindow[],
  duration: number,
  carried: (t: number) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanContactWindow[] {
  const range: number =
    AutoMovieEngineDefaultHumanoidRom.leftFoot!.abduction!.max;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return contacts.map(
    (
      c: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanContactWindow => {
      if (c.part !== "leftFoot" && c.part !== "rightFoot") return c;
      const bone: AutoMovieHumanoidBone = c.part;
      const side: AutoMovieHumanSide = c.part === "leftFoot" ? "left" : "right";
      const toes: AutoMovieHumanoidBone = `${side}Toes`;
      const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
        body,
        [bone, toes],
      );
      function shown(ratio: number): IAutoMovieResolvedBones {
        return bones(
          resolve({
            ...carried(ratio * duration),
            limbs: {},
          }).pose,
        );
      }
      const a: IAutoMovieResolvedBones = shown(c.start);
      const b: IAutoMovieResolvedBones = shown(c.end);
      const rollA: number = humanFootRoll(
        a[AutoMovieEngineBoneIndex[bone]]!.worldRotation,
      );
      const rollB: number = humanFootRoll(
        b[AutoMovieEngineBoneIndex[bone]]!.worldRotation,
      );
      const rolled: IAutoMovieResolvedBones =
        Math.abs(rollA) > Math.abs(rollB) ? a : b;
      const most: number = Math.abs(rollA) > Math.abs(rollB) ? rollA : rollB;
      if (Math.abs(most) <= range) return c;
      // The edge lies where the foot's own shape reaches when so rolled: the
      // drop of its lowest collider below the ball's sole point, over the
      // roll's sine, is the edge's distance from the midline; at least half
      // the foot's breadth across the metatarsal heads.
      const ball: number = prepareHumanFootSockets(body, side)(rolled).find(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean => s.socket === "ball",
      )!.point.y;
      const low: number = prepareHumanColliderMinima(body, [[bone, toes]])(
        rolled,
      )[0]!;
      const half: number = Math.max(
        body.measure.footBreadth / 2,
        (ball - low) / Math.sin((Math.abs(most) * Math.PI) / 180),
      );
      return { ...c, socket: prepareHumanFootEdge(body, side)(-most, half) };
    },
  );
}
