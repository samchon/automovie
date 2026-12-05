import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";

/**
 * A selected silhouette and optional fixed members of its dimension bands.
 */
export interface ICreateScenicContainerParams extends Partial<Record<CreateScenicContainerDimension, number>> {
  /**
   * The selected silhouette.
   */
  kind: CreateScenicContainerKind;

  /**
   * The model id in the scene. Defaults to scenicContainer.
   */
  id?: string;
}
