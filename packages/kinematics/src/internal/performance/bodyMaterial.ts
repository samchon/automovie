import type {
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerRequest,
  IAutoMovieModelPublication,
} from "@automovie/interface";

import type { FootSole } from "../body-solve/FootSole";
import type { IBodyMaterial } from "../body-solve/IBodyMaterial";
import { humanSocket } from "./humanSocket";
import type { IRig } from "./retainedRigs";

/** Read the segments and soles of a performer's measured body, null where the model has none. */
export function bodyMaterial(
  request: Pick<IAutoMovieCompilerRequest, "model">,
  model: Model.ISource | IAutoMovieModelPublication,
  rig: IRig | undefined,
): IBodyMaterial | null {
  if (typeof model !== "object" || !("target" in model) || model.target !== "human") return null;
  const human = { target: "human" as const, id: model.id, scope: model.scope };
  const known = rig?.segments;
  const read = known ? undefined : request.model.product(human, { type: "humanSegments" });
  const segments = known ?? (read?.success ? read.value : undefined);
  if (!segments) return null;
  const sole = (side: "Left" | "Right"): FootSole => (["heel", "ball", "toe"] as const).flatMap((part) => {
    const site = `${part}${side}` as const;
    const measured = rig?.sites.get(site);
    if (measured) return [{ bone: measured.bone, local: measured.frame.position }];
    const socket = request.model.product(human, { type: "humanoidSite", site });
    if (!socket.success) return [];
    const { bone, frame } = humanSocket(socket.value);
    return [{ bone, local: frame.position }];
  });
  return { segments, soles: { leftFoot: sole("Left"), rightFoot: sole("Right") } };
}
