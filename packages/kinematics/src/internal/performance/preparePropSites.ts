import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IRetainedProps } from "./retainedProps";

export function preparePropSites(
  request: IAutoMovieCompilerRequest,
  { props, selection }: IPerformanceSnapshot,
): IAutoMovieResult<IRetainedProps, IAutoMovieCompilerFinding, null> {
  const sites = new Map<string, Map<string, Frame>>();
  for (const [index, prop] of props.entries()) {
    const { id, subject, mounted, held, worn, mate } = prop;
    if ([mounted, held, worn, mate, prop.fixed].filter(Boolean).length > 1 ||
        (mate?.type === "socket" && (mate.blade !== id || mate.carrier === id)))
      return motionFailure("motion.prop", "conflict", id, "a single placement authority",
        "The prop has incompatible initial attachments.", ["props", index]);
    if (!subject) continue;
    const model: IAutoMovieCompilerModel.ISource = subject.type === "reference"
      ? { target: subject.target, id: subject.id, scope: subject.scope }
      : { target: subject.type, id: subject.id, scope: [...(selection.scope ?? []),
        { type: "performance", id: selection.id }, { type: "prop", id }] };
    const available = request.model.product(model, { type: "affordances" });
    if (!available.success) return available;
    const frames = new Map<string, Frame>();
    for (const item of available.value)
      frames.set(item.id, { position: item.frame.translation, rotation: item.frame.rotation });
    sites.set(id, frames);
  }
  return { success: true, value: { declarations: props, sites } };
}
