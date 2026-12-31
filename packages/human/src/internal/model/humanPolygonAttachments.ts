import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieHumanBranch,
  IAutoMovieHumanProducts,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { admitFigureBranches } from "../figure-rig/admitFigureBranches";
import { extendFigureRig } from "../figure-rig/extendFigureRig";
import { placeFigureBranches } from "../figure-rig/placeFigureBranches";

/**
 * Bind the same admitted surfaces as the motion rig without preparing a skin.
 *
 * A carrier's first anatomical station is its pivot. The static drawing
 * and the player share the same carrier-local triangles and rest frame.
 */
export function humanPolygonAttachments(input: IInput): IResult {
  const frames: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const { carrier, position: [x, y, z] } of input.joints)
    if (!frames.has(carrier))
      frames.set(carrier, { position: { x, y, z }, rotation: AutoMovieGeometryQuaternion.identity() });
  const admitted = admitFigureBranches(
    input.branches,
    new Set(frames.keys()),
    "human.polygon",
  );
  const extension = extendFigureRig(
    { type: "rig", id: "human", links: [] },
    admitted.value,
    undefined,
    frames.keys(),
  );
  const bones: IDrawing["bones"] = [];
  const attachments: IDrawing["attachments"] = [];
  const physical: Set<string> = new Set(
    extension.rig.links.filter(({ solids }) => solids.length).map(
      ({ id }) => id,
    ),
  );
  for (
    const { bone, frame, joint, surfaces } of
    placeFigureBranches(extension, frames)
  ) {
    bones.push({
      bone,
      parent: joint.parent,
      rest: {
        translation: joint.frame.position,
        rotation: joint.frame.rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
    });
    attachments.push({
      bone,
      frame,
      decorative: !physical.has(bone),
      surfaces: surfaces.map(({ id, positions, indices, closed }) => ({
        id,
        positions: Array.from(positions),
        indices: Array.from(indices),
        closed,
      })),
    });
  }
  return {
    success: true,
    value: { bones, attachments },
    warnings: admitted.warnings,
  };
}

interface IInput {
  readonly branches: readonly IAutoMovieHumanBranch[];
  readonly joints: IAutoMovieHumanProducts.IHumanoid["joints"];
}

interface IDrawing {
  readonly bones: IAutoMovieCompilerModelProvider.IBone[];
  readonly attachments: IAutoMovieHumanProducts.IPolygonAttachment[];
}

interface IResult {
  readonly success: true;
  readonly value: IDrawing;
  readonly warnings: ReturnType<typeof admitFigureBranches>["warnings"];
}
