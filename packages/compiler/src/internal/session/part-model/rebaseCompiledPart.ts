import {
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPlace,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { setOwnProperty } from "../../records/setOwnProperty";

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
    t.x === 0 && t.y === 0 && t.z === 0 &&
    r.x === 0 && r.y === 0 && r.z === 0 && Math.abs(r.w) === 1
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

  const shiftAffordances = <Item extends IAutoMovieModelPlace>(
    list: readonly Item[],
  ): Item[] =>
    list.map((aff) => ({
      ...aff,
      frame: shiftTransform(aff.frame),
    }));

  const shiftPart = (part: IAutoMovieGeometryPartCompiled["model"]["parts"][number]) => ({
    ...part,
    transform: shiftTransform(
      part.transform ?? {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    ),
  });
  const parts = compiled.scene.parts.map(shiftPart);
  // Topology emits a feature beside each part. A later drawing may reorder them.
  let byId: Map<string, IAutoMovieTransform> | undefined;
  const features = compiled.features.map((feature, index) => {
    const part = parts[index];
    if (part?.id === feature.partId) return { ...feature, frame: part.transform };
    byId ??= new Map(parts.map(({ id, transform }) => [id, transform]));
    return { ...feature, frame: byId.get(feature.partId) ?? shiftTransform(feature.frame) };
  });

  // Only model-fixed ends use model coordinates. A moving part or site
  // supplies its own transformed frame when the line is read.
  function end(point: IAutoMovieCompiledModel.ILineEnd): IAutoMovieCompiledModel.ILineEnd {
    return point.type === "part" && point.part === null
      ? { ...point, at: shiftPoint(point.at) }
      : point;
  }
  function guide(pass: IAutoMovieCompiledModel.ILinePass): IAutoMovieCompiledModel.ILinePass {
    const at = end(pass.at);
    if (at === pass.at) return pass;
    const { round } = pass;
    return {
      at,
      round: round && {
        ...round,
        axis: round.axis && AutoMovieGeometryQuaternion.rotateVector(shift.rotation, round.axis),
        side: round.side && AutoMovieGeometryQuaternion.rotateVector(shift.rotation, round.side),
      },
    };
  }
  function line(span: IAutoMovieCompiledModel.ILine): IAutoMovieCompiledModel.ILine {
    const from = end(span.from);
    const to = end(span.to);
    if (from === span.from && to === span.to && !span.through) return span;
    return {
      ...span, from, to,
      ...(span.through && { through: span.through.map(guide) }),
      ...(from !== span.from && span.section && {
        section: {
          ...span.section,
          across: AutoMovieGeometryQuaternion.rotateVector(shift.rotation, span.section.across),
        },
      }),
    };
  }

  const solids: Record<string, readonly IAutoMoviePhysicalShape[]> = {};
  for (const [partId, list] of Object.entries(compiled.solids)) {
    setOwnProperty(solids, partId, list.map((solid) => ({
      ...solid,
      transform: shiftRigid(solid.transform),
    })));
  }

  const contacts = compiled.contacts.map((contact) => ({
    ...contact,
    point: shiftPoint(contact.point),
    normal: AutoMovieGeometryQuaternion.rotateVector(shift.rotation, contact.normal),
  }));

  const linkFrames: Record<string, IAutoMovieTransform> = {};
  // Pose and attachment readers take the fixed link as identity. Move its
  // local rows into the new frame. Moving links inherit the shift through
  // their first joint, so their local rows must stay unchanged.
  const root = compiled.rootLink;
  for (const [linkId, frame] of Object.entries(compiled.linkFrames))
    setOwnProperty(linkFrames, linkId, linkId === root ? frame : shiftTransform(frame));

  const joints = compiled.joints.map((joint) =>
    joint.parent === null ? { ...joint, rest: shiftTransform(joint.rest) } : joint,
  );

  function frames<T extends IAutoMovieGeometryPartCompiled.IPort | IAutoMovieGeometryPartCompiled.ISite>(
    rows: Readonly<Record<string, T>>,
  ): Record<string, T> {
    const result: Record<string, T> = {};
    for (const [name, row] of Object.entries(rows)) {
      const restFrame = shiftTransform(row.restFrame);
      setOwnProperty(result, name, { ...row, restFrame, frame: row.link === root ? restFrame : row.frame });
    }
    return result;
  }

  function placed<T extends IAutoMovieGeometryPartCompiled.IOccurrence | IAutoMovieGeometryPartCompiled.IBoundary>(
    row: T,
  ): T {
    const restFrame = shiftTransform(row.restFrame);
    return { ...row, restFrame, frameInLink: row.link === root ? restFrame : row.frameInLink };
  }

  function mass<T extends Pick<IAutoMovieGeometryPartCompiled.IMassItem, "link" | "localCom" | "localInertiaRotation">>(
    row: T,
  ): T {
    return row.link === root ? {
      ...row,
      localCom: shiftPoint(row.localCom),
      localInertiaRotation: AutoMovieGeometryQuaternion.multiply(shift.rotation, row.localInertiaRotation),
    } : row;
  }
  // Even an omitted mass request can materialize rows for overflow validation.
  const properties = compiled.model.properties &&
    AutoMovieGeometryModel.transformMassProperties(compiled.model.properties, shift);
  const rootMass = Object.hasOwn(compiled.linkProperties, root) ? compiled.linkProperties[root] : undefined;
  const linkProperties = rootMass ? {
    ...compiled.linkProperties,
    [root]: AutoMovieGeometryModel.transformMassProperties(rootMass, shift),
  } : compiled.linkProperties;
  // A refused aggregate can still retain valid individual contributions.
  let moments: Record<string, IAutoMovieGeometryPartCompiled["moments"][string]> | undefined;
  for (const id in compiled.moments) {
    if (!Object.hasOwn(compiled.moments, id)) continue;
    const row = compiled.moments[id]!;
    setOwnProperty(moments ??= {}, id, {
      ...row,
      centerOfMass: shiftPoint(row.centerOfMass),
      inertiaRotation: AutoMovieGeometryQuaternion.multiply(shift.rotation, row.inertiaRotation),
    });
  }
  const boundaries: Record<string, IAutoMovieGeometryPartCompiled.IBoundary> = {};
  for (const [name, boundary] of Object.entries(compiled.boundaries))
    setOwnProperty(boundaries, name, placed(boundary));

  // A rolling band is carried by its turning joint. Only its model frame moves.
  const bands: Record<string, IAutoMovieGeometryPartCompiled.IBand> = {};
  for (const [name, band] of Object.entries(compiled.bands))
    setOwnProperty(bands, name, { ...band, restFrame: shiftTransform(band.restFrame) });

  return {
    ...compiled,
    scene: {
      ...compiled.scene,
      parts,
      ...(compiled.scene.body && { body: {
        ...compiled.scene.body,
        centerOfMass: properties?.centerOfMass ?? (compiled.scene.body.centerOfMass && shiftPoint(compiled.scene.body.centerOfMass)),
      } }),
      ...(compiled.scene.lights && { lights: compiled.scene.lights.map((entry) =>
        entry.link === null ? { ...entry, light: { ...entry.light, transform: shiftTransform(entry.light.transform) } } : entry) }),
      ...(compiled.scene.affordances
        ? { affordances: shiftAffordances(compiled.scene.affordances) }
        : {}),
    },
    model: {
      ...compiled.model,
      properties,
      spans: compiled.model.spans.length ? compiled.model.spans.map(line) : compiled.model.spans,
      parts: compiled.model.parts === compiled.scene.parts ? parts : compiled.model.parts.map(shiftPart),
      affordances: shiftAffordances(compiled.model.affordances),
    },
    features,
    moments: moments ?? compiled.moments,
    linkProperties,
    solids,
    contacts,
    linkFrames,
    joints,
    ports: frames(compiled.ports),
    sites: frames(compiled.sites),
    bands,
    occurrences: compiled.occurrences.map(placed),
    boundaries,
    seams: compiled.seams.map((seam) => ({
      ...seam, a: seam.a && placed(seam.a), b: seam.b && placed(seam.b),
    })),
    ...(compiled.deferredMass && { deferredMass: compiled.deferredMass.map(mass) }),
    ...(compiled.pendingAllocated && { pendingAllocated: compiled.pendingAllocated.map((entry) =>
      ({ ...entry, cells: entry.cells.map(mass) })) }),
    ...(compiled.bodyGroups && { bodyGroups: compiled.bodyGroups.map((group) => group.link === root
      ? { ...group, solids: group.solids.map((solid) => ({ ...solid, transform: shiftRigid(solid.transform) })) }
      : group) }),
    ...(compiled.forms && { forms: compiled.forms.map((entry) => entry.link === root
      ? { ...entry, form: { ...entry.form, transform: shiftRigid(entry.form.transform) } }
      : entry) }),
    ...(compiled.webs && { webs: Object.fromEntries(Object.entries(compiled.webs).map(([name, web]) =>
      [name, { ...web, anchors: web.anchors.map((anchor) => anchor.link === root
        ? { ...anchor, localPoint: shiftPoint(anchor.localPoint) } : anchor) }])) }),
  };
}
