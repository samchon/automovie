import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { putDownTargetRequireRigid } from "./putDownTargetRequireRigid";

/*
 * The raw rigid socket frame at the prop's displayed articulation state.
 */
export function putDownTargetSocketFrame(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
  seconds: number,
): IAutoMovieRigidTransform {
  const prop: string = reader.prop.subject;
  const contacts: readonly IAutoMovieAffordance[] =
    reader.prop.articulate === undefined
      ? (reader.prop.affordances ?? [])
      : reader.prop.articulate(reader.state?.(seconds) ?? {}).affordances;
  const found: IAutoMovieAffordance | undefined = contacts.find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "onto",
      value: `${prop}.${id}`,
      feasible: {
        kind: "alternatives",
        values: contacts.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason: `${prop} has no socket named ${id}`,
      fix: "name a socket the prop declares",
    });
  const frame: IAutoMovieRigidTransform = {
    position: found.frame.translation,
    rotation: found.frame.rotation,
  };
  putDownTargetRequireRigid(frame, `${prop}.${id}`, seconds);
  return frame;
}
