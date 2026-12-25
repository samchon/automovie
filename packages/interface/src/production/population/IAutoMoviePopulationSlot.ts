import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** One member of a population, regenerated from its slot. */
export interface IAutoMoviePopulationSlot {
  /** Zero-based slot in the population. */
  slot: number;

  /**
   * Id of the member: the node of a hero, `population:<id>:<place>` for a place
   * that is stated with an id, and `population:<id>:slot:<six digits>` otherwise.
   */
  node: string;

  /** Node of the scene that shows this member, or null. */
  actor: string | null;

  /** Model group that this member shows. */
  model: string;

  /** Prototype that gave the group, `default` for the population's own. */
  prototype: string;

  /** Where the member stands in the world, metres. */
  position: IAutoMovieVector3;

  /** Heading of its population in the world, degrees. */
  facingDeg: number;

  /**
   * Turn of the member in the world: the heading of the population, its lean with
   * the ground, the way that a path faces it and its stated or seeded turn.
   */
  rotation: IAutoMovieQuaternion;

  /** Seeded scale on all axes; `scale3` is what places the member. */
  scale: number;

  /** Scale on each axis: stated, seeded per axis, or `scale` on all. */
  scale3: IAutoMovieVector3;

  /** Whether the member is drawn. */
  visible: boolean;

  /** Its swatch, `#RRGGBB` in sRGB. */
  palette: string;

  /** Its value of each declared trait. */
  traits: Record<string, number>;

  /** Where it begins the motion that its model repeats, a share in `[0, 1)`. */
  motionPhase: number;
}
