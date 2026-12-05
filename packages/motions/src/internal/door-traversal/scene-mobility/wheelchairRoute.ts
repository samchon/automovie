import type { IAutoMovieMotionHumanScene } from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { HumanHandrimStroke } from "../../mobility-aids/handrim/HumanHandrimStroke";
import { humanTravelLeafOpenDoor } from "../humanTravelLeafOpenDoor";

import type { IAssisted } from "./IAssisted";
import { wheelchairDoorway } from "./wheelchairDoorway";
import { prepareDoorway } from "./prepareDoorway";
import { prepareRimStroke } from "./prepareRimStroke";

/*
 * Mobility aids in shared everyday spaces: a manual wheelchair through a
 * declared doorway, and a cane, crutch or walker route with a pause and
 * optional help. Body, aid and helper stay independent fixtures; the scene
 * keeps their relationship. Doorway clearance follows the swept width of the
 * rolling chair with its pushing hands (wheelchair doorway experiments,
 * J-STAGE aija 82:905 and fst 24:121): the opening must hold both wheels'
 * handrims plus a forearm and the authored margin on each side.
 */

/**
 * A wheelchair route: a named helper opens the leaf first when the doorway
 * is held, the rider's first stroke admits the doorway after it, and the
 * further strokes follow on the chair's authored trajectory. The rider ends
 * seated at the trajectory's end for the next task.
 * Parameter chain: The rider's chain, seated on the chair.
 * Parameter route: The doorway stroke, further strokes and leaf handling.
 * Returns: The rider's chain and, for a held leaf, the helper's chain.
 */
export function wheelchairRoute<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  route: IAutoMovieMotionHumanScene.IWheelchairRoute,
): IAssisted<Chain> {
  const door: string = `${route.id}/door`;
  const helper: AutoMovieMotionHumanChain | undefined =
    route.leaf.type === "held"
      ? AutoMovieMotionHumanChain.subject(route.leaf.helper).play({
          name: "openDoor",
          template: humanTravelLeafOpenDoor,
          params: {
            door: route.leaf.door,
            handle: route.leaf.handle,
            duration: route.leaf.duration,
            ...(route.leaf.hand === undefined
              ? {}
              : { hand: route.leaf.hand }),
          },
          anchor: door,
          reads: [route.leaf.door],
        })
      : undefined;
  let rider: Chain = chain.play({
    name: wheelchairDoorway.name,
    template: prepareDoorway,
    params: route.doorway,
    anchor: `${route.id}/doorway`,
    reads: [route.doorway.on],
  });
  if (helper !== undefined) rider = rider.sync({ of: door, event: "end" });
  const {
    through: _through,
    aperture: _aperture,
    margin: _margin,
    ...stroke
  }: IAutoMovieMotionHumanScene.IWheelchairDoorway = route.doorway;
  for (let i: number = 0; i < (route.strokes ?? 0); ++i)
    rider = rider.play({
      name: HumanHandrimStroke.name,
      template: prepareRimStroke,
      params: stroke,
      anchor: `${route.id}/stroke${i + 1}`,
      reads: [stroke.on],
    });
  return helper === undefined ? { actor: rider } : { actor: rider, helper };
}
