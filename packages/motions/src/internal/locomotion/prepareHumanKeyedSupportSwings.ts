import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportSwing as ISwing } from "./IPrepareHumanKeyedSupportSwing";

/** A static support between two key poses moves through one cleared swing key. */
export function prepareHumanKeyedSupportSwings(contacts: readonly IHumanKeyedSupportContact[]): ISwing[] {
  const ordered: readonly IHumanKeyedSupportContact[] = [...contacts].sort(
    (a, b): number => a.start - b.start,
  );
  const previous: Partial<Record<IHumanKeyedSupportContact["window"]["part"], IHumanKeyedSupportContact>> = {};
  const swings: ISwing[] = [];
  for (const contact of ordered) {
    const part: IHumanKeyedSupportContact["window"]["part"] = contact.window.part;
    const before: IHumanKeyedSupportContact | undefined = previous[part];
    previous[part] = contact;
    if (before === undefined || before.end >= contact.start || before.frame !== contact.frame) continue;
    const from: IAutoMovieRigidTransform = before.at(before.end);
    const to: IAutoMovieRigidTransform = contact.at(contact.start);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(from.position, to.position)(
      0.5,
    );
    swings.push({
      contact,
      time: before.end + (contact.start - before.end) / 2,
      frame: {
        position: {
          ...middle,
          y: Math.max(from.position.y, to.position.y) + contact.lift,
        },
        rotation: from.rotation,
      },
    });
  }
  return swings;
}
