
import { design as humanPopulationDesign } from "./human-population/design";
import { cycle as humanPopulationCycle } from "./human-population/cycle";
import { standing as humanPopulationStanding } from "./human-population/standing";

/**
 * Background members handed to the instanced population layer: their places as
 * one formation design, and their motion as a cycle of a performed template
 * member's own displayed poses, so a background soldier marches the march the
 * foreground marches.
 *
 * A population is a detail the author declares (`IHumanEnsemble.detail`), never
 * a camera's choice. A population uses steady motion because a population
 * member cannot be synced, cut or reached, so `cycle` refuses a template whose
 * window is not inside one stepping action. `standing` holds the pose of one
 * settled stand at every phase. The design lays the formation's blocks for the
 * engine's own `formationSlotPosition`, whose placement with the facing turned
 * about is the formation's (`HumanFormation`), so a population member stands on
 * the slot it would have had as a performer; the performed members are its hero
 * overrides.
 */
export const HumanPopulation = {
  design: humanPopulationDesign,
  cycle: humanPopulationCycle,
  standing: humanPopulationStanding,
};
