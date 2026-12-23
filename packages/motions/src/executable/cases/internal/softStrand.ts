import { AutoMovieArchetypeCord } from "@automovie/archetypes";
import type { AutoMovieHumanoidBone, IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { SOFT_SOLVER } from "./SOFT_SOLVER";
import { socialActCase } from "./socialActCase";

/**
 * A soft strand that hangs from a bone of the first performer.
 *
 * Its particle 0 is the root, and the others hang under it at even distances.
 *
 * @param props The strand, its root on the bone and where that root is as the scene opens.
 * @returns The strand as a prop.
 */
export function softStrand(props: softStrand.IProps): IAutoMovieMotionPerformance.IProp {
  const { id, bone, offset, root, length, diameter, linearMass, particles } = props;
  return AutoMovieMotionHumanObject.textile({
    id, location: here(),
    // The strand is made along +X, which stands up here.
    frame: socialActCase.at(root.x, root.y - length / 2, root.z, 90, { x: 0, y: 0, z: 1 }),
    subject: AutoMovieArchetypeCord.create({ location: here(), id, model: "rope", length, diameter, linearMass }),
  }, {
    columns: 1, rows: particles, friction: 0.4, solver: SOFT_SOLVER,
    anchors: [{ id: "root", particle: 0, position: null, binding: { kind: "actor-bone", actor: "a", bone, offset } }],
  });
}

/** Companion types of {@link softStrand}. */
export namespace softStrand {
  export interface IProps {
    readonly id: string;
    readonly bone: AutoMovieHumanoidBone;

    /** Metres from the joint to the root, on the axes of the bone. */
    readonly offset: IAutoMovieVector3;

    /** The root in the world as the performer stands at the beginning. */
    readonly root: IAutoMovieVector3;

    /** Metres, metres and kilograms a metre. */
    readonly length: number;
    readonly diameter: number;
    readonly linearMass: number;
    readonly particles: number;
  }
}
