import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieModelPlace,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Rebase a compiled part model so that {@link mountPort}'s rest frame lies at the model origin.
 *
 * Used for environment part-use slots (`object`, `building` opening fill, `furnishing` piece,
 * `carrier` car, `carrier` stop fitting and `terrain` species) so the filling's mount port
 * stands directly on the environment placement frame, matching `applySpaceSlots` in part spaces
 * while preserving every part, link, joint, control, site and port identifier.
 */
export function rebaseCompiledPart(
  compiled: IAutoMovieGeometryPartCompiled,
  mountPort: IAutoMovieGeometryPartCompiled.IPort,
): IAutoMovieGeometryPartCompiled {
  const { translation: t, rotation: r } = mountPort.restFrame;
  if (
    Math.abs(t.x) <= 1e-12 &&
    Math.abs(t.y) <= 1e-12 &&
    Math.abs(t.z) <= 1e-12 &&
    Math.abs(r.x) <= 1e-12 &&
    Math.abs(r.y) <= 1e-12 &&
    Math.abs(r.z) <= 1e-12 &&
    Math.abs(Math.abs(r.w) - 1) <= 1e-12
  )
    return compiled;

  const shift: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse({
    position: t,
    rotation: r,
  });
  const composeShift = AutoMovieGeometryRigidTransform.prepareCompose(shift);
  const shiftPoint = AutoMovieGeometryRigidTransform.preparePoint(shift);

  const shiftRigid = (frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
    composeShift(frame);

  const shiftTransform = (frame: IAutoMovieTransform): IAutoMovieTransform => {
    const next = composeShift({
      position: frame.translation,
      rotation: frame.rotation,
    });
    return {
      translation: next.position,
      rotation: next.rotation,
      scale: frame.scale,
    };
  };

  const shiftAffordances = (
    list: readonly IAutoMovieModelPlace[] | undefined,
  ): readonly IAutoMovieModelPlace[] | undefined =>
    list?.map((aff) => ({
      ...aff,
      frame: shiftTransform(aff.frame),
    }));

  const parts = compiled.scene.parts.map((part) => ({
    ...part,
    transform: shiftTransform(
      part.transform ?? {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    ),
  }));

  const solids: Record<string, readonly IAutoMoviePhysicalShape[]> = {};
  for (const [partId, list] of Object.entries(compiled.solids)) {
    solids[partId] = list.map((solid) => ({
      ...solid,
      transform: shiftRigid(solid.transform),
    }));
  }

  const contacts = compiled.contacts.map((contact) => ({
    ...contact,
    point: shiftPoint(contact.point),
    normal: AutoMovieGeometryQuaternion.rotateVector(shift.rotation, contact.normal),
  }));

  const linkFrames: Record<string, IAutoMovieTransform> = {};
  for (const [linkId, frame] of Object.entries(compiled.linkFrames))
    linkFrames[linkId] = shiftTransform(frame);

  const joints = compiled.joints.map((joint) =>
    joint.parent === null ? { ...joint, rest: shiftTransform(joint.rest) } : joint,
  );

  const ports: Record<string, IAutoMovieGeometryPartCompiled.IPort> = {};
  for (const [name, port] of Object.entries(compiled.ports)) {
    ports[name] = {
      ...port,
      restFrame: shiftTransform(port.restFrame),
      ...(port.link === compiled.rootLink ? { frame: shiftTransform(port.frame) } : {}),
    };
  }

  const sites: Record<string, IAutoMovieGeometryPartCompiled.ISite> = {};
  for (const [name, site] of Object.entries(compiled.sites)) {
    sites[name] = {
      ...site,
      restFrame: shiftTransform(site.restFrame),
      ...(site.link === compiled.rootLink ? { frame: shiftTransform(site.frame) } : {}),
    };
  }

  const sceneAffordances = shiftAffordances(compiled.scene.affordances);
  const modelAffordances = shiftAffordances(compiled.model.affordances) ?? [];
  const modelParts = compiled.model.parts.map((part) => ({
    ...part,
    transform: shiftTransform(
      part.transform ?? {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    ),
  }));

  return {
    ...compiled,
    scene: {
      ...compiled.scene,
      parts,
      ...(sceneAffordances !== undefined ? { affordances: sceneAffordances } : {}),
    },
    model: {
      ...compiled.model,
      parts: modelParts,
      affordances: modelAffordances,
    },
    solids,
    contacts,
    linkFrames,
    joints,
    ports,
    sites,
  };
}
