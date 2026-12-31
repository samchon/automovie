import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieRigSite,
  IAutoMovieRigSolidMesh,
  IAutoMovieRigSymmetry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { NO_MASS } from "./NO_MASS";
import { buildFigureBranch } from "./buildFigureBranch";
import { figureMirror } from "./figureMirror";

/**
 * Add the same joints in the drawing and motion rigs.
 *
 * Only an attachment to an original link needs the change of basis from
 * the motion link to the skin link. A reflected joint rotates about an axial
 * vector, so its X component stays and its Y and Z components change sign.
 * The centre and inertia transform by S and S I S for S = diag(-1, 1, 1).
 */
export function extendFigureRig(
  rig: IAutoMovieRig,
  branches: readonly IAutoMovieHumanBranch[],
  inSkin?: (anchor: string) => IAutoMovieRigidTransform,
  anchors?: Iterable<string>,
): { rig: IAutoMovieRig; surfaces: Map<string, readonly IAutoMovieRigSolidMesh[]> } {
  const links: IAutoMovieRigLink[] = [];
  const joints: IAutoMovieRigJoint[] = [];
  const sites: IAutoMovieRigSite[] = [];
  const pairs: IAutoMovieRigSymmetry.IPart[] = [];
  const surfaces: Map<string, readonly IAutoMovieRigSolidMesh[]> = new Map();
  const opposite: Map<string, string> = new Map();
  if (branches.some(({ pair }) => pair !== undefined)) {
    // The skin and the rest drawing may have only the anatomical links.
    // Use the same pairing as the motion rig before extending it.
    const roots: Set<string> = new Set(
      anchors ?? rig.links.map(({ id }) => id),
    );
    const mirror = rig.symmetries?.find(({ id }) => id === AutoMovieHumanRigIds.MIRROR)
      ?? figureMirror(roots, []);
    for (const { from, to } of mirror.parts)
      if (roots.has(from) && roots.has(to)) opposite.set(from, to);
  }
  for (const branch of branches) {
    const first: string = "branch/" + branch.id;
    const second: string | undefined = branch.pair && "branch/" + branch.pair;
    const parent: string = surfaces.has("branch/" + branch.anchor)
      ? "branch/" + branch.anchor
      : branch.anchor;
    add(branch, first, parent, false);
    if (second) {
      add(branch, second, opposite.get(parent) ?? parent, true);
      opposite.set(first, second);
      opposite.set(second, first);
      pair(first, second);
      if (branch.site) pair(first + "/site", second + "/site");
    }
  }
  return {
    surfaces,
    rig: {
      ...rig,
      links: [...rig.links, ...links],
      joints: [...rig.joints ?? [], ...joints],
      ...(sites.length && { sites: [...rig.sites ?? [], ...sites] }),
      ...(links.some((link) => link.solids.length) && {
        materials: [...rig.materials ?? [], { id: "branch" }],
      }),
      ...(pairs.length && rig.symmetries && {
        symmetries: rig.symmetries.map((symmetry) => ({
          ...symmetry, parts: [...symmetry.parts, ...pairs],
        })),
      }),
    },
  };

  function pair(from: string, to: string): void {
    pairs.push({ from, to }, { from: to, to: from });
  }

  function add(
    branch: IAutoMovieHumanBranch,
    id: string,
    parent: string,
    reflected: boolean,
  ): void {
    const shape: IAutoMovieRigSolidMesh[] = buildFigureBranch(
      branch,
      id,
      reflected,
    );
    surfaces.set(id, shape);
    const local: IAutoMovieRigidTransform = reflected
      ? mirror(branch.frame)
      : branch.frame;
    const frame: IAutoMovieRigidTransform = inSkin && !surfaces.has(parent)
      ? AutoMovieGeometryRigidTransform.prepareCompose(inSkin(parent))(local)
      : local;
    const mass: IAutoMovieRigMass | undefined = branch.mass;
    links.push({
      id,
      mass: branch.decorative
        ? NO_MASS
        : mass && reflected
          ? {
              ...mass,
              centre: { ...mass.centre, x: -mass.centre.x },
              products: {
                x: mass.products.x,
                y: -mass.products.y,
                z: -mass.products.z,
              },
            }
          : (mass ?? null),
      solids: branch.decorative ? [] : shape,
      ...(!branch.decorative && { drawn: 0 }),
    });
    joints.push({
      id,
      parent,
      child: id,
      frame,
      motion: {
        type: "axes",
        axes: (branch.turns ?? []).map(({ id: axis, direction, range }) => ({
          id: axis,
          motion: "turn",
          range,
          rest: 0,
          direction: reflected
            ? { x: direction.x, y: -direction.y, z: -direction.z }
            : direction,
        })),
      },
    });
    if (branch.site)
      sites.push({
        id: id + "/site",
        on: { type: "link", id, frame: reflected ? mirror(branch.site) : branch.site },
        surface: { type: "point" },
        material: "branch",
      });
  }
}

function mirror(
  { position, rotation }: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: { ...position, x: -position.x },
    rotation: { ...rotation, y: -rotation.y, z: -rotation.z },
  };
}
