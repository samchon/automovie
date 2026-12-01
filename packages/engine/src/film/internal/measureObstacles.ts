import type { IAutoMovieSubjectBox } from "@automovie/interface";
import {
  IAutoMovieModel,
  IAutoMovieScene,
  IAutoMovieValidation,
} from "@automovie/interface";
import { AutoMovieEngineModelValidation } from "../../validation/AutoMovieEngineModelValidation";
import { AutoMovieEngineFraming } from "../AutoMovieEngineFraming";
import { cameraClearanceDeformationRadius } from "./cameraClearanceDeformationRadius";
import type { IMeasuredObstacle } from "./IMeasuredObstacle";
import type { IMeasureObstaclesProps } from "./IMeasureObstaclesProps";
import { safeThrownDescription } from "./safeThrownDescription";

/*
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
  const animated: string[] = [...Object.keys(props.motions)];
  for (const clip of props.objectMotions)
    for (const track of clip.tracks)
      if (track.channel.kind === "node") animated.push(track.channel.node);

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
      let extent: IAutoMovieSubjectBox | null;
      let radius: number = 0;
      try {
        const validation: IAutoMovieValidation = AutoMovieEngineModelValidation.validateModel({
          model,
        });
        if (validation.success === false) {
          const first: (typeof validation.violations)[number] =
            validation.violations[0]!;
          throw new Error(
            `model contract fails at ${first.path}: ${first.expected}`,
          );
        }
        extent = AutoMovieEngineFraming.computeModelRestExtent(model);
        if (extent !== null && animated.includes(node.id))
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
        bounds: animated.includes(node.id)
          ? null
          : AutoMovieEngineFraming.nodeSubjectBox(node.transform, extent),
        radius,
      });
    },
  );
  return measured;
}
