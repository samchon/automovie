import {
  IAutoMovieModel,
  IAutoMovieScene,
  IAutoMovieConstraintValidation,
  type IAutoMovieSubjectBox,
} from "@automovie/interface";

import { modelRestExtent } from "../model-rest-geometry/modelRestExtent";
import { validateModel } from "../model-validation/validateModel";
import { nodeSubjectBox } from "../shot-framing/nodeSubjectBox";
import type { IMeasureObstaclesProps } from "./IMeasureObstaclesProps";
import type { IMeasuredObstacle } from "./IMeasuredObstacle";
import { cameraClearanceDeformationRadius } from "./cameraClearanceDeformationRadius";
import { safeThrownDescription } from "./safeThrownDescription";

/**
 * Validate and bound every staged node once, pushing a refusal for each node
 * whose model is absent, invalid, empty or unboundable.
 */
export function measureObstacles(props: IMeasureObstaclesProps): IMeasuredObstacle[] {
  const models: Map<string, IAutoMovieModel> = new Map(
    props.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
      model.id,
      model,
    ]),
  );
  const animated = new Set(Object.keys(props.motions));
  for (const clip of props.objectMotions)
    for (const track of clip.tracks)
      if (track.channel.kind === "node") animated.add(track.channel.node);

  const measured: IMeasuredObstacle[] = [];
  props.scene.nodes.forEach(
    (node: IAutoMovieScene["nodes"][number], index: number): void => {
      const model: IAutoMovieModel | undefined = models.get(node.model);
      const path: string = `$staged.scene.nodes[${index}].model`;
      if (model === undefined) {
        props.out.push(
          "type",
          path,
          `camera clearance cannot measure current obstacle "${node.id}" because model "${node.model}" is absent or has no geometry`,
          node.model,
        );
        return;
      }
      const validation: IAutoMovieConstraintValidation = validateModel({ model });
      if (!validation.success || validation.warnings !== undefined) {
        const modelPath = `$input.models[${props.models.lastIndexOf(model)}]`;
        const findings = validation.success ? validation.warnings ?? []
          : [...validation.errors, ...(validation.warnings ?? [])];
        props.out.items.push(...findings.map((finding) => ({
          ...finding,
          path: modelPath + finding.path.slice("$input".length),
        })));
        if (!validation.success) return;
      }
      let extent: IAutoMovieSubjectBox | null;
      let radius: number = 0;
      const moving = animated.has(node.id);
      try {
        extent = modelRestExtent(model);
        if (extent !== null && moving)
          radius = cameraClearanceDeformationRadius(model, extent);
      } catch (error) {
        props.out.push(
          "type",
          path,
          `camera clearance cannot derive a conservative current bound for obstacle "${node.id}": ${safeThrownDescription(error)}`,
          node.model,
        );
        return;
      }
      if (extent === null) {
        props.out.push(
          "type",
          path,
          `camera clearance cannot measure current obstacle "${node.id}" because model "${node.model}" is absent or has no geometry`,
          node.model,
        );
        return;
      }
      measured.push({
        node,
        bounds: moving
          ? null
          : nodeSubjectBox(node.transform, extent),
        radius,
      });
    },
  );
  return measured;
}
