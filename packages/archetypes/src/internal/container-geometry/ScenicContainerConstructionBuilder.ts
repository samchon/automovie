import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { CreateScenicContainerAffordance } from "./CreateScenicContainerAffordance";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

/**
 * A selected scenic support construction, with all dimensions in the saved
 * units.
 */
export type ScenicContainerConstructionBuilder<Id extends CreateScenicContainerAffordance | "mount"> =
  AutoMovieArchetypeBuilder<Id, CreateScenicContainerDimension>;
