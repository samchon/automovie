import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEffector,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { QUADRUPED_ENTITY_SOLE } from "./QUADRUPED_ENTITY_SOLE";
import { localQuadrupedEntityFrame } from "./localQuadrupedEntityFrame";

/**
 * The first hindquarters vertex to touch the standing plane when the body
 * turns back around its foreleg roots. Packard and Alvarez's Canid Ethogram
 * defines a sit by contact at the rear with the forelegs extended.
 *
 * A point finds the plane when its vertical drop from the pivot is
 * `dy cos(angle) + dz sin(angle)`. The rising branch of this cosine gives
 * each vertex's first angle directly. The smallest is the hull's support.
 * @param animal The animal at rest.
 * @param rest Every link's rest frame in the model.
 * @param feet The feet whose lowest contact is the standing plane.
 * @returns The pelvis effector, or null when the hindquarters have no hull or
 * no vertex reaches the plane before a quarter turn.
 */
export function haunchesQuadrupedEntityArchetype(
  animal: AutoMovieArchetype,
  rest: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>>,
  feet: readonly IAutoMovieEffector<AutoMovieQuadrupedLink>[],
): IAutoMovieEffector<AutoMovieQuadrupedLink> | null {
  const part: IAutoMovieModelPart | undefined = animal.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === "hindquarters",
  );
  const cell: AutoMovieArchetypeConvexCell.ICell | undefined =
    animal.convexCells.get("hindquarters");
  if (
    part?.transform === undefined ||
    part.transform === null ||
    cell?.geometry !== part.geometry
  )
    return null;
  const frame: NonNullable<IAutoMovieModelPart["transform"]> = part.transform;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      rest.leftForeScapula.position,
      rest.rightForeScapula.position,
    ),
    0.5,
  );
  const floor: number = Math.min(
    ...feet.map((foot: IAutoMovieEffector<AutoMovieQuadrupedLink>): number =>
      rest[foot.link].position.y +
      AutoMovieEngineQuaternion.rotateVectorY(
        rest[foot.link].rotation,
        foot.contact.position,
      ),
    ),
  );
  const height: number = pivot.y - floor;
  let contact: IAutoMovieVector3 | null = null;
  let angle: number = Math.PI / 2;
  for (const vertex of cell.points) {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.translation,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, vertex),
    );
    const dy: number = pivot.y - point.y;
    const dz: number = pivot.z - point.z;
    const distance: number = Math.hypot(dy, dz);
    if (dy >= height || dz <= 0 || distance < height) continue;
    const touch: number = Math.atan2(dz, dy) - Math.acos(height / distance);
    if (touch >= angle) continue;
    contact = point;
    angle = touch;
  }
  if (contact === null) return null;
  const pitch: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      (angle * 180) / Math.PI,
    );
  return {
    id: "haunches",
    kind: "pelvis",
    link: "hindquarters",
    contact: localQuadrupedEntityFrame(rest.hindquarters, {
      position: contact,
      rotation: AutoMovieEngineQuaternion.multiply(pitch, QUADRUPED_ENTITY_SOLE),
    }),
    chain: [],
  };
}
