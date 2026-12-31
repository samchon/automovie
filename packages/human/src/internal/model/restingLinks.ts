import {
  AutoMovieGeometryDependency,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPolygonContactProfile } from "./IHumanPolygonContactProfile";
import { humanFinding } from "./humanFinding";
import type { overlappingParts } from "./overlappingParts";

/**
 * Place a collision profile once in dependency order.
 *
 * An empty link transmits the rest frame to its children. A mesh owns a
 * physical link even when there is no convex proxy for the overlap query.
 * That query takes offsets in model axes, so rotate each proxy about its
 * own joint before applying sampled turns.
 */
export function restingLinks(
  { links, joints = [] }: IHumanPolygonContactProfile,
): IAutoMovieResult<readonly IPart[], ReturnType<typeof humanFinding>, null> {
  const errors: ReturnType<typeof humanFinding>[] = [];
  const index: Map<string, number> = new Map();
  const incoming: Map<number, number> = new Map();
  const parents: number[][] = links.map(() => []);
  const producer: string = "human.polygonContacts";
  for (const [i, { id }] of links.entries()) {
    if (index.has(id))
      errors.push(humanFinding(producer, "range", ["links", i, "id"],
        "a unique link", "Repeated contact link.", id));
    else index.set(id, i);
  }
  for (const [i, { parent, child }] of joints.entries()) {
    const from: number | undefined = index.get(parent);
    const to: number | undefined = index.get(child);
    if (from === undefined)
      errors.push(humanFinding(producer, "reference", ["joints", i, "parent"],
        "an existing parent link", "Missing contact parent.", parent));
    if (to === undefined)
      errors.push(humanFinding(producer, "reference", ["joints", i, "child"],
        "an existing child link", "Missing contact child.", child));
    else if (incoming.has(to))
      errors.push(humanFinding(producer, "range", ["joints", i, "child"],
        "one incoming joint per child", "Several joints carry the same contact link.", child));
    else {
      incoming.set(to, i);
      if (from !== undefined) parents[to]!.push(from);
    }
  }
  const plan = AutoMovieGeometryDependency.prepare(parents);
  if (!plan.success) for (const { witness } of plan.errors) {
    const slot: number = witness[0]!;
    errors.push(
      humanFinding(
        producer,
        "reference",
        ["joints", incoming.get(slot)!, "parent"],
        "an acyclic joint tree",
        "Cyclic contact path: " + witness.map((i) => links[i]!.id).join(" -> "),
        links[slot]!.id,
      ),
    );
  }
  if (!links.length || links.length - incoming.size > 1)
    errors.push(humanFinding(producer, "reference", ["links"],
      "one root link", "A contact profile needs one root.", links.length - incoming.size));
  if (!plan.success || errors.length)
    return { success: false, value: null, errors };
  const order = plan.value.select([...links.keys()]);
  if (!order.success) return {
    success: false, value: null,
    errors: order.errors.map(({ reason }) => humanFinding(producer, "reference", ["links"], "an ordered tree", reason)),
  };

  const parts: IPart[] = [];
  const frames: IAutoMovieRigidTransform[] = [];
  const owners: (string | null)[] = [];
  for (const slot of order.value) {
    const { id, solids } = links[slot]!;
    const parent: number | undefined = parents[slot]![0];
    const frame: IAutoMovieRigidTransform = parent === undefined
      ? AutoMovieGeometryRigReadingOperations.IDENTITY
      : AutoMovieGeometryRigidTransform.prepareCompose(frames[parent]!)(joints[incoming.get(slot)!]!.frame);
    frames[slot] = frame;
    const above: string | null = parent === undefined ? null : owners[parent]!;
    owners[slot] = solids.length ? id : above;
    if (!solids.length) continue;
    const meshes: string[] = [];
    const shapes: IAutoMoviePhysicalShape[] = [];
    const { x, y, z } = frame.rotation;
    const rotate = x === 0 && y === 0 && z === 0
      ? undefined
      : AutoMovieGeometryRigidTransform.prepareCompose({
          position: AutoMovieGeometryRigReadingOperations.IDENTITY.position,
          rotation: frame.rotation,
        });
    for (const shape of solids)
      if (shape.kind === "mesh") meshes.push(shape.id);
      else if (
        shape.kind === "hull" ||
        shape.kind === "capsule" ||
        shape.kind === "sphere" ||
        shape.kind === "box"
      )
        shapes.push(rotate ? { ...shape, transform: rotate(shape.transform) } : shape);
    parts.push({
      bone: id,
      parent: above,
      origin: frame.position,
      shapes,
      meshes,
    });
  }
  return { success: true, value: parts };
}

interface IPart extends overlappingParts.IPart {
  readonly meshes: readonly string[];
}
