import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
} from "@automovie/interface";

import { linkPlace } from "../rig-pose/linkPlace";
import { linkTurn } from "../rig-pose/linkTurn";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import type { INestedSkinRig } from "./INestedSkinRig";
import { invertFrame } from "./invertFrame";
import { transformSkinRig } from "./transformSkinRig";

/**
 * Combine a model's own drawing rig with those of any nested rigged assemblies.
 *
 * One nested rig alone preserves its own root transformed into model space. Multiple
 * rigs attach each nested root link beneath the outer root (or its carrying link) via a
 * fixed zero-axis joint so the combined rig retains one tree and exact rest frames.
 */
export function mergeSkinRigs(
  modelId: string,
  own: IAutoMovieSkinRig | null,
  nested: readonly INestedSkinRig[],
  allocate: (name: string) => string,
): IAutoMovieSkinRig | null {
  if (own === null && nested.length === 0) return null;
  if (own === null && nested.length === 1)
    return transformSkinRig(nested[0]!.rig, nested[0]!.frame);

  const base: IAutoMovieSkinRig = own ?? {
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    rig: {
      type: "rig",
      id: modelId,
      links: [{ id: allocate("root"), mass: null, solids: [] }],
      joints: [],
    },
  };
  if (nested.length === 0) return base;

  const baseChildren: ReadonlySet<string> = new Set(
    (base.rig.joints ?? []).map((joint) => joint.child),
  );
  const baseRootLink: string =
    base.rig.links.find((link) => !baseChildren.has(link.id))?.id ??
    base.rig.links[0]?.id ??
    allocate("root");
  let baseFrames: ReadonlyMap<string, IAutoMovieTransform> | undefined;
  const linkWorld = (linkId: string): IAutoMovieTransform => {
    if (linkId === baseRootLink)
      return of(base.root.position, base.root.rotation);
    if (baseFrames === undefined) {
      const resolved: Map<string, IAutoMovieTransform> = new Map();
      try {
        const posed = prepareRigPoser(base);
        posed.rig.links.forEach(({ id }, index) => {
          resolved.set(
            id,
            of(linkPlace(posed.rest.frames, index), linkTurn(posed.rest.frames, index)),
          );
        });
      } catch {
        resolved.set(baseRootLink, of(base.root.position, base.root.rotation));
      }
      baseFrames = resolved;
    }
    return baseFrames.get(linkId) ?? of(base.root.position, base.root.rotation);
  };

  const links = [...base.rig.links];
  const joints: IAutoMovieRigJoint[] = [...(base.rig.joints ?? [])];
  const channels = [...(base.rig.channels ?? [])];
  const controls: Record<string, { readonly target: string; readonly axisId?: string }> = {
    ...(base.rig.controls ?? {}),
  };
  const couplings = [...(base.rig.couplings ?? [])];
  const shares = [...(base.rig.shares ?? [])];
  const sites = [...(base.rig.sites ?? [])];
  const restPairs = [...(base.rig.restPairs ?? [])];
  const ends = [...(base.rig.ends ?? [])];
  const carriers = [...(base.rig.carriers ?? [])];
  const symmetries = [...(base.rig.symmetries ?? [])];
  const loose = [...(base.rig.loose ?? [])];
  const materials = [...(base.rig.materials ?? [])];
  const relations = [...(base.rig.relations ?? [])];
  const landmarks = [...(base.rig.landmarks ?? [])];
  const sounds = [...(base.rig.sounds ?? [])];
  const habits = [...(base.rig.habits ?? [])];
  const twists = [...(base.twists ?? [])];
  const floors = [...(base.floors ?? [])];
  const readings = [...(base.readings ?? [])];

  const existingLinkIds: ReadonlySet<string> = new Set(
    base.rig.links.map((link) => link.id),
  );
  for (const child of nested) {
    const parentLink: string =
      child.ownerLink !== null && existingLinkIds.has(child.ownerLink)
        ? child.ownerLink
        : baseRootLink;
    const childWorld: IAutoMovieTransform = compose(
      child.frame,
      of(child.rig.root.position, child.rig.root.rotation),
    );
    const parentWorld: IAutoMovieTransform =
      parentLink === baseRootLink && own === null
        ? identity()
        : linkWorld(parentLink);
    const localFrame: IAutoMovieTransform = compose(
      invertFrame(parentWorld),
      childWorld,
    );
    links.push(...child.rig.rig.links);
    joints.push({
      id: allocate(child.rootLink),
      parent: parentLink,
      child: child.rootLink,
      frame: {
        position: localFrame.translation,
        rotation: localFrame.rotation,
      },
      motion: { type: "axes", axes: [] },
    });
    if (child.rig.rig.joints) joints.push(...child.rig.rig.joints);
    if (child.rig.rig.channels) channels.push(...child.rig.rig.channels);
    if (child.rig.rig.controls) Object.assign(controls, child.rig.rig.controls);
    if (child.rig.rig.couplings) couplings.push(...child.rig.rig.couplings);
    if (child.rig.rig.shares) shares.push(...child.rig.rig.shares);
    if (child.rig.rig.sites) sites.push(...child.rig.rig.sites);
    if (child.rig.rig.restPairs) restPairs.push(...child.rig.rig.restPairs);
    if (child.rig.rig.ends) ends.push(...child.rig.rig.ends);
    if (child.rig.rig.carriers) carriers.push(...child.rig.rig.carriers);
    if (child.rig.rig.symmetries) symmetries.push(...child.rig.rig.symmetries);
    if (child.rig.rig.loose) loose.push(...child.rig.rig.loose);
    if (child.rig.rig.materials) materials.push(...child.rig.rig.materials);
    if (child.rig.rig.relations) relations.push(...child.rig.rig.relations);
    if (child.rig.rig.landmarks) landmarks.push(...child.rig.rig.landmarks);
    if (child.rig.rig.sounds) sounds.push(...child.rig.rig.sounds);
    if (child.rig.rig.habits) habits.push(...child.rig.rig.habits);
    if (child.rig.twists) twists.push(...child.rig.twists);
    if (child.rig.floors) floors.push(...child.rig.floors);
    if (child.rig.readings) readings.push(...child.rig.readings);
  }

  const rig: IAutoMovieRig = {
    type: "rig",
    id: base.rig.id,
    links,
    ...(joints.length > 0 && { joints }),
    ...(channels.length > 0 && { channels }),
    ...(Object.keys(controls).length > 0 && { controls }),
    ...(couplings.length > 0 && { couplings }),
    ...(shares.length > 0 && { shares }),
    ...(sites.length > 0 && { sites }),
    ...(restPairs.length > 0 && { restPairs }),
    ...(ends.length > 0 && { ends }),
    ...(carriers.length > 0 && { carriers }),
    ...(symmetries.length > 0 && { symmetries }),
    ...(loose.length > 0 && { loose }),
    ...(materials.length > 0 && { materials }),
    ...(relations.length > 0 && { relations }),
    ...(landmarks.length > 0 && { landmarks }),
    ...(sounds.length > 0 && { sounds }),
    ...(habits.length > 0 && { habits }),
  };

  return {
    rig,
    root: base.root,
    ...(twists.length > 0 && { twists }),
    ...(floors.length > 0 && { floors }),
    ...(readings.length > 0 && { readings }),
  };
}
