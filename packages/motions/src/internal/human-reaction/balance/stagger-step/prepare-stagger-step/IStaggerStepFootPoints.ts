import {
  prepareHumanFootPoint,
} from "../../../../dance-choreography/prepareHumanFootPoint";

/**
 * One foot's prepared sole points.
 */
export type IStaggerStepFootPoints = Record<
  "ball" | "heel" | "sole",
  ReturnType<ReturnType<typeof prepareHumanFootPoint>>
>;
