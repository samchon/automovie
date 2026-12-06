import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePatternInstanceTransforms,
  IAutoMoviePatternInstancing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { scale } from "../vectors/vector3/scale";
import type { IResolvedPanel } from "./IResolvedPanel";
import { resolveFacets } from "./resolveFacets";
import { resolvePanel } from "./resolvePanel";

export function patternInstanceTransforms(
  props: IAutoMoviePatternInstanceTransforms.IProps,
): IAutoMoviePatternInstancing {
  positive(props.thickness, "pattern module thickness");
  const flat: IResolvedPanel = resolvePanel(
    { u: 0, v: 0 },
    props.frame,
    "pattern face frame",
  );
  const panels: Map<string, IResolvedPanel> = resolveFacets(
    props.result,
    props.facets ?? [],
  );
  const transforms: IAutoMovieExplicitInstanceTransform[] = [];
  const cut: string[] = [];
  for (const placement of props.result.placements) {
    if (placement.cut !== "none") {
      cut.push(placement.id);
      continue;
    }
    const panel: IResolvedPanel = panels.get(placement.zone) ?? flat;
    const angle: number =
      placement.rotationDeg * DEG2RAD;
    const axisU: IAutoMovieVector3 = add(
      scale(panel.u, Math.cos(angle)),
      scale(panel.v, Math.sin(angle)),
    );
    const slot: IAutoMovieExplicitInstanceTransform = {
      id: placement.id,
      translation: add(
        panel.origin,
        add(
          scale(
            panel.u,
            placement.center.u - panel.anchor.u,
          ),
          scale(
            panel.v,
            placement.center.v - panel.anchor.v,
          ),
        ),
      ),
      rotation: quaternionFromBasis(
        axisU,
        cross(panel.normal, axisU),
        panel.normal,
      ),
      scale: {
        x: placement.size.u,
        y: placement.size.v,
        z: props.thickness,
      },
    };
    if (props.prototypes !== undefined) {
      const prototype: string | undefined = props.prototypes[placement.variant];
      if (prototype === undefined)
        throw new Error(
          `pattern occurrence "${placement.id}" draws variant ${placement.variant}, which the ${props.prototypes.length} declared prototypes do not cover`,
        );
      slot.prototype = prototype;
    }
    transforms.push(slot);
  }
  return { transforms, cut };
}
