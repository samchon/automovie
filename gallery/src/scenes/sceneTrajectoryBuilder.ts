import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";

/** Resolve the trajectory expression paired with the live constructor. */
export function sceneTrajectoryBuilder(producer: string): string {
  return ArchetypeRegistry.trajectory(producer).expression;
}
