import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type { IHumanGripContact } from "./IHumanGripContact";
import type { IHumanPreparedGripContact } from "./IHumanPreparedGripContact";

/** Prepare fixed grip-socket geometry or read it from each displayed hand. */
export function prepareHumanPropGripOffset<Live extends unknown[]>(
  offset: HumanGripOffset<Live>,
): IHumanPreparedGripContact<Live> {
  if (typeof offset === "function")
    return { read: (hand, ...live): IHumanGripContact => prepareHumanGripContactGeometry(offset(hand, ...live)) };
  const fixed: IHumanGripContact = prepareHumanGripContactGeometry(offset);
  return { fixed, read: (): IHumanGripContact => fixed };
}

type HumanGripOffset<Live extends unknown[]> =
  | IAutoMovieRigidTransform
  | ((hand: IAutoMovieRigidTransform, ...live: Live) => IAutoMovieRigidTransform);

/** Locate the socket by inverting the grip-to-prop offset. */
function prepareHumanGripContactGeometry(offset: IAutoMovieRigidTransform): IHumanGripContact {
  return {
    point: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(offset.rotation),
      AutoMovieEngineVector3.scale(offset.position, -1),
    ),
    rotation: { ...offset.rotation },
  };
}
